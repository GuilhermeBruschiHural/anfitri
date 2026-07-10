#!/usr/bin/env bash
# E2E: webhook do WhatsApp — verify GET, assinatura HMAC, ingestão multi-tenant,
# idempotência, assinatura inválida (401) e fail-closed (conta desconhecida).
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"; cd "$ROOT"
API=http://localhost:3001; TMP=$(mktemp -d); JARA="$TMP/a.jar"
APP_SECRET='e2e-meta-app-secret'; VERIFY_TOK='e2e-verify-token'
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }
jget(){ node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s)$1 ?? ''))}catch{process.stdout.write('')}})"; }
DBPW=$(grep '^DATABASE_URL' .env | sed -E 's#.*://[^:]+:([^@]+)@.*#\1#')
psql(){ docker exec -e PGPASSWORD="$DBPW" imobia-postgres psql -U imobia -d imobia -tA "$@"; }
# assina o corpo (arquivo) com HMAC-SHA256 → sha256=<hex>
sign(){ node -e "const c=require('crypto'),fs=require('fs');process.stdout.write('sha256='+c.createHmac('sha256',process.argv[2]).update(fs.readFileSync(process.argv[1])).digest('hex'))" "$1" "$APP_SECRET"; }

lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true; sleep 1
META_APP_SECRET="$APP_SECRET" META_WEBHOOK_VERIFY_TOKEN="$VERIFY_TOK" NODE_ENV=development \
  node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!; trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT
UP=0; for i in $(seq 1 40); do curl -fsS "$API/health" >/dev/null 2>&1 && { UP=1; break; }; sleep 0.5; done
[ "$UP" = 1 ] && ok "API no ar (com META_APP_SECRET)" || { bad "API não subiu"; tail -20 "$TMP/api.log"; exit 1; }

TS=$(date +%s); PW='Test1234!secure'
curl -sS -c "$JARA" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner A\",\"companyName\":\"Imob A\"}" >/dev/null
ORG=$(curl -sS -b "$JARA" "$API/api/organization" | jget '.id')
PNID="PNID_$TS"
psql -c "INSERT INTO whatsapp_accounts (id,\"organizationId\",\"phoneNumberId\",\"wabaId\",\"phoneNumber\",\"displayName\",\"accessTokenEncrypted\",\"webhookVerifyToken\",status,\"createdAt\",\"updatedAt\") VALUES ('wa-$TS','$ORG','$PNID','WABA1','+5511999990000','Imob A WA','enc:dummy','vtok','CONNECTED'::\"WhatsappStatus\",now(),now());" >/dev/null
ok "org + WhatsappAccount CONNECTED ($PNID)"

echo "== verify GET =="
CH=$(curl -sS "$API/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=$VERIFY_TOK&hub.challenge=CHALLENGE123")
[ "$CH" = "CHALLENGE123" ] && ok "verify token correto ecoa o challenge" || bad "challenge inesperado: $CH"
CODE=$(curl -sS "$API/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=errado&hub.challenge=x" -o /dev/null -w '%{http_code}')
[ "$CODE" = 403 ] && ok "verify token errado → 403" || bad "esperava 403, veio $CODE"

echo "== POST mensagem com assinatura válida =="
cat > "$TMP/msg.json" <<JSON
{"object":"whatsapp_business_account","entry":[{"id":"WABA","changes":[{"field":"messages","value":{"messaging_product":"whatsapp","metadata":{"phone_number_id":"$PNID"},"contacts":[{"profile":{"name":"Cliente WA"},"wa_id":"5511977770001"}],"messages":[{"from":"5511977770001","id":"wamid.$TS.1","timestamp":"1720000000","type":"text","text":{"body":"Tenho interesse no apartamento"}}]}}]}]}
JSON
CODE=$(curl -sS -X POST "$API/api/webhooks/whatsapp" -H 'content-type: application/json' -H "x-hub-signature-256: $(sign "$TMP/msg.json")" --data-binary @"$TMP/msg.json" -o /dev/null -w '%{http_code}')
[ "$CODE" = 200 ] && ok "POST assinado → 200" || bad "esperava 200, veio $CODE"
LID=$(curl -sS -b "$JARA" "$API/api/leads?q=5511977770001" | jget '[0].id')
[ -n "$LID" ] && ok "lead criado a partir da mensagem (via phoneNumberId→org)" || bad "lead não criado"
# Conta só as mensagens INBOUND: a resposta da IA (OUTBOUND) é assíncrona e não deve
# interferir na asserção de ingestão/idempotência do webhook.
inbound(){ curl -sS -b "$JARA" "$API/api/leads/$LID/messages" | jget ".filter(x=>x.direction==='INBOUND').length"; }
IN=$(inbound)
[ "$IN" = "1" ] && ok "1 mensagem INBOUND no histórico" || bad "INBOUND != 1 (veio $IN)"
CH=$(curl -sS -b "$JARA" "$API/api/leads/$LID/messages" | jget ".find(x=>x.direction==='INBOUND').channel")
[ "$CH" = "WHATSAPP" ] && ok "canal WHATSAPP, direção INBOUND" || bad "canal inesperado ($CH)"

echo "== idempotência: reenvio do mesmo wamid não duplica =="
curl -sS -X POST "$API/api/webhooks/whatsapp" -H 'content-type: application/json' -H "x-hub-signature-256: $(sign "$TMP/msg.json")" --data-binary @"$TMP/msg.json" -o /dev/null -w '%{http_code}' >/dev/null
[ "$(inbound)" = "1" ] && ok "reenvio idempotente (ainda 1 INBOUND)" || bad "duplicou mensagem INBOUND"

echo "== assinatura inválida → 401 =="
CODE=$(curl -sS -X POST "$API/api/webhooks/whatsapp" -H 'content-type: application/json' -H "x-hub-signature-256: sha256=deadbeef" --data-binary @"$TMP/msg.json" -o /dev/null -w '%{http_code}')
[ "$CODE" = 401 ] && ok "assinatura inválida → 401" || bad "esperava 401, veio $CODE"
CODE=$(curl -sS -X POST "$API/api/webhooks/whatsapp" -H 'content-type: application/json' --data-binary @"$TMP/msg.json" -o /dev/null -w '%{http_code}')
[ "$CODE" = 401 ] && ok "sem assinatura → 401" || bad "esperava 401, veio $CODE"

echo "== fail-closed: phoneNumberId desconhecido não cria nada =="
cat > "$TMP/unk.json" <<JSON
{"object":"whatsapp_business_account","entry":[{"id":"WABA","changes":[{"field":"messages","value":{"messaging_product":"whatsapp","metadata":{"phone_number_id":"PNID_DESCONHECIDO"},"contacts":[{"profile":{"name":"X"},"wa_id":"5511900000000"}],"messages":[{"from":"5511900000000","id":"wamid.$TS.unk","timestamp":"1720000000","type":"text","text":{"body":"oi"}}]}}]}]}
JSON
CODE=$(curl -sS -X POST "$API/api/webhooks/whatsapp" -H 'content-type: application/json' -H "x-hub-signature-256: $(sign "$TMP/unk.json")" --data-binary @"$TMP/unk.json" -o /dev/null -w '%{http_code}')
[ "$CODE" = 200 ] && ok "conta desconhecida → 200 (ACK, sem reentrega)" || bad "esperava 200, veio $CODE"
[ -z "$(curl -sS -b "$JARA" "$API/api/leads?q=5511900000000" | jget '[0].id')" ] && ok "fail-closed: nenhum lead criado p/ conta desconhecida" || bad "VAZAMENTO: criou lead"

echo ""; echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"; exit 0
