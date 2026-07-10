#!/usr/bin/env bash
# E2E: conexão de conta WhatsApp por org (API) → webhook passa a funcionar; token
# nunca é exposto; disconnect para o atendimento (fail-closed).
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"; cd "$ROOT"
API=http://localhost:3001; TMP=$(mktemp -d); JAR="$TMP/a.jar"
APP_SECRET='e2e-meta-app-secret'; VERIFY_TOK='e2e-verify-token'
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }
jget(){ node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s)$1 ?? ''))}catch{process.stdout.write('')}})"; }
sign(){ node -e "const c=require('crypto'),fs=require('fs');process.stdout.write('sha256='+c.createHmac('sha256',process.argv[2]).update(fs.readFileSync(process.argv[1])).digest('hex'))" "$1" "$APP_SECRET"; }
post(){ curl -sS -X POST "$API/api/webhooks/whatsapp" -H 'content-type: application/json' -H "x-hub-signature-256: $(sign "$1")" --data-binary @"$1" -o /dev/null -w '%{http_code}'; }

lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true; sleep 1
META_APP_SECRET="$APP_SECRET" META_WEBHOOK_VERIFY_TOKEN="$VERIFY_TOK" NODE_ENV=development \
  node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!; trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT
UP=0; for i in $(seq 1 40); do curl -fsS "$API/health" >/dev/null 2>&1 && { UP=1; break; }; sleep 0.5; done
[ "$UP" = 1 ] && ok "API no ar" || { bad "API não subiu"; tail -20 "$TMP/api.log"; exit 1; }

TS=$(date +%s); PW='Test1234!secure'; PNID="PN_$TS"
curl -sS -c "$JAR" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner\",\"companyName\":\"Imob A\"}" >/dev/null

echo "== estado inicial: sem conta =="
[ "$(curl -sS -b "$JAR" "$API/api/whatsapp/account")" = "null" ] && ok "GET account = null (sem conta)" || bad "conta inesperada"

echo "== conectar via API (token criptografado) =="
R=$(curl -sS -b "$JAR" -X POST "$API/api/whatsapp/account" -H 'content-type: application/json' \
  -d "{\"phoneNumberId\":\"$PNID\",\"wabaId\":\"W1\",\"phoneNumber\":\"+5511999990000\",\"displayName\":\"Imob A\",\"accessToken\":\"EAAG-token-secreto-123456\"}")
[ "$(echo "$R" | jget '.connected')" = "true" ] && ok "conta conectada (CONNECTED)" || bad "connect falhou: $R"
echo "$R" | grep -qi 'EAAG-token-secreto' && bad "VAZOU o token na resposta" || ok "token NÃO aparece na resposta"
echo "$(curl -sS -b "$JAR" "$API/api/whatsapp/account")" | grep -qi 'EAAG-token-secreto' && bad "token vaza no GET" || ok "token NÃO aparece no GET"

echo "== webhook agora funciona nesse número (sem SQL) =="
cat > "$TMP/m.json" <<JSON
{"object":"whatsapp_business_account","entry":[{"changes":[{"value":{"metadata":{"phone_number_id":"$PNID"},"contacts":[{"profile":{"name":"Cli"},"wa_id":"5511977770077"}],"messages":[{"from":"5511977770077","id":"wamid.$TS.a","timestamp":"1720000000","type":"text","text":{"body":"oi"}}]}}]}]}
JSON
[ "$(post "$TMP/m.json")" = "200" ] && ok "webhook 200" || bad "webhook != 200"
LID=$(for i in $(seq 1 20); do id=$(curl -sS -b "$JAR" "$API/api/leads?q=5511977770077" | jget '[0].id'); [ -n "$id" ] && { echo "$id"; break; }; sleep 0.3; done)
[ -n "$LID" ] && ok "lead criado a partir do número conectado" || bad "lead não criado"

echo "== desconectar → webhook para de atender (fail-closed) =="
[ "$(curl -sS -b "$JAR" -X DELETE "$API/api/whatsapp/account" -o /dev/null -w '%{http_code}')" = "204" ] && ok "DELETE 204" || bad "disconnect falhou"
cat > "$TMP/m2.json" <<JSON
{"object":"whatsapp_business_account","entry":[{"changes":[{"value":{"metadata":{"phone_number_id":"$PNID"},"contacts":[{"profile":{"name":"Cli2"},"wa_id":"5511966660066"}],"messages":[{"from":"5511966660066","id":"wamid.$TS.b","timestamp":"1720000001","type":"text","text":{"body":"oi2"}}]}}]}]}
JSON
post "$TMP/m2.json" >/dev/null
sleep 1
[ -z "$(curl -sS -b "$JAR" "$API/api/leads?q=5511966660066" | jget '[0].id')" ] && ok "conta desconectada não cria lead (fail-closed)" || bad "criou lead com conta desconectada"

echo ""; echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -30 "$TMP/api.log"; exit 0
