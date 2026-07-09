#!/usr/bin/env bash
# E2E: agente SDR responde a mensagem inbound (provider em modo mock, sem chaves).
# Verifica: resposta OUTBOUND (sentBy AI) persistida; handover curto-circuita a IA.
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"; cd "$ROOT"
API=http://localhost:3001; TMP=$(mktemp -d); JAR="$TMP/a.jar"
APP_SECRET='e2e-meta-app-secret'; VERIFY_TOK='e2e-verify-token'
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }
jget(){ node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s)$1 ?? ''))}catch{process.stdout.write('')}})"; }
DBPW=$(grep '^DATABASE_URL' .env | sed -E 's#.*://[^:]+:([^@]+)@.*#\1#')
psql(){ docker exec -e PGPASSWORD="$DBPW" imobia-postgres psql -U imobia -d imobia -tA "$@"; }
sign(){ node -e "const c=require('crypto'),fs=require('fs');process.stdout.write('sha256='+c.createHmac('sha256',process.argv[2]).update(fs.readFileSync(process.argv[1])).digest('hex'))" "$1" "$APP_SECRET"; }
post(){ curl -sS -X POST "$API/api/webhooks/whatsapp" -H 'content-type: application/json' -H "x-hub-signature-256: $(sign "$1")" --data-binary @"$1" -o /dev/null -w '%{http_code}'; }
# conta as mensagens da timeline do lead (bounded poll)
count(){ curl -sS -b "$JAR" "$API/api/leads/$1/messages" | jget '.length'; }
wait_count(){ for i in $(seq 1 30); do [ "$(count "$1")" = "$2" ] && return 0; sleep 0.3; done; return 1; }

lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true; sleep 1
META_APP_SECRET="$APP_SECRET" META_WEBHOOK_VERIFY_TOKEN="$VERIFY_TOK" NODE_ENV=development \
  node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!; trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT
UP=0; for i in $(seq 1 40); do curl -fsS "$API/health" >/dev/null 2>&1 && { UP=1; break; }; sleep 0.5; done
[ "$UP" = 1 ] && ok "API no ar" || { bad "API não subiu"; tail -20 "$TMP/api.log"; exit 1; }

TS=$(date +%s); PW='Test1234!secure'
curl -sS -c "$JAR" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner\",\"companyName\":\"Imob A\"}" >/dev/null
ORG=$(curl -sS -b "$JAR" "$API/api/organization" | jget '.id'); PNID="PN_$TS"
psql -c "INSERT INTO whatsapp_accounts (id,\"organizationId\",\"phoneNumberId\",\"wabaId\",\"phoneNumber\",\"displayName\",\"accessTokenEncrypted\",\"webhookVerifyToken\",status,\"createdAt\",\"updatedAt\") VALUES ('wa-$TS','$ORG','$PNID','W','+551199','Imob','enc:dummy','v','CONNECTED'::\"WhatsappStatus\",now(),now());" >/dev/null
ok "org + WhatsappAccount CONNECTED"

echo "== inbound → agente responde (OUTBOUND sentBy AI) =="
cat > "$TMP/m1.json" <<JSON
{"object":"whatsapp_business_account","entry":[{"changes":[{"value":{"metadata":{"phone_number_id":"$PNID"},"contacts":[{"profile":{"name":"Cliente"},"wa_id":"5511977770009"}],"messages":[{"from":"5511977770009","id":"wamid.$TS.1","timestamp":"1720000000","type":"text","text":{"body":"Oi, tenho interesse num apartamento"}}]}}]}]}
JSON
[ "$(post "$TMP/m1.json")" = "200" ] && ok "webhook 200" || bad "webhook != 200"
LID=$(for i in $(seq 1 20); do id=$(curl -sS -b "$JAR" "$API/api/leads?q=5511977770009" | jget '[0].id'); [ -n "$id" ] && { echo "$id"; break; }; sleep 0.3; done)
[ -n "$LID" ] && ok "lead criado" || bad "lead não criado"
if wait_count "$LID" 2; then ok "timeline com 2 msgs (inbound + resposta da IA)"; else bad "IA não respondeu (timeline=$(count "$LID"))"; fi
T=$(curl -sS -b "$JAR" "$API/api/leads/$LID/messages")
[ "$(echo "$T" | jget '[1].sentBy')" = "AI" ] && ok "resposta é sentBy=AI" || bad "sentBy inesperado"
[ "$(echo "$T" | jget '[1].direction')" = "OUTBOUND" ] && ok "resposta é OUTBOUND" || bad "direction inesperado"
echo "$T" | grep -q 'corretor já vai te atender' && ok "conteúdo do agente (mock) presente" || bad "conteúdo inesperado"

echo "== handover: IA não responde quando handoverToHuman =="
psql -c "UPDATE conversations SET \"handoverToHuman\"=true WHERE \"leadId\"='$LID';" >/dev/null
cat > "$TMP/m2.json" <<JSON
{"object":"whatsapp_business_account","entry":[{"changes":[{"value":{"metadata":{"phone_number_id":"$PNID"},"contacts":[{"profile":{"name":"Cliente"},"wa_id":"5511977770009"}],"messages":[{"from":"5511977770009","id":"wamid.$TS.2","timestamp":"1720000100","type":"text","text":{"body":"ainda ai?"}}]}}]}]}
JSON
post "$TMP/m2.json" >/dev/null
if wait_count "$LID" 3; then ok "2ª msg entrou (timeline=3)"; else bad "2ª inbound não entrou (=$(count "$LID"))"; fi
sleep 1
[ "$(count "$LID")" = "3" ] && ok "IA NÃO respondeu (handover curto-circuitou)" || bad "IA respondeu apesar do handover (=$(count "$LID"))"

echo ""; echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"; exit 0
