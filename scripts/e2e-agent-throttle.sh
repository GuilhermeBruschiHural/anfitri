#!/usr/bin/env bash
# E2E: teto de respostas da IA por conversa/minuto (BT-015). Com cap=2, 3 mensagens
# inbound geram no máximo 2 respostas da IA.
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"; cd "$ROOT"
API=http://localhost:3001; TMP=$(mktemp -d); JAR="$TMP/a.jar"
APP_SECRET='e2e-meta-app-secret'
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }
jget(){ node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s)$1 ?? ''))}catch{process.stdout.write('')}})"; }
DBPW=$(grep '^DATABASE_URL' .env | sed -E 's#.*://[^:]+:([^@]+)@.*#\1#')
psql(){ docker exec -e PGPASSWORD="$DBPW" imobia-postgres psql -U imobia -d imobia -tA "$@"; }
sign(){ node -e "const c=require('crypto'),fs=require('fs');process.stdout.write('sha256='+c.createHmac('sha256',process.argv[2]).update(fs.readFileSync(process.argv[1])).digest('hex'))" "$1" "$APP_SECRET"; }
aicount(){ curl -sS -b "$JAR" "$API/api/leads/$1/messages" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s).filter(m=>m.sentBy==='AI').length))}catch{process.stdout.write('0')}})"; }
inbound(){ # $1=json path, $2=phone, $3=wamid, $4=body
  cat > "$1" <<JSON
{"object":"whatsapp_business_account","entry":[{"changes":[{"value":{"metadata":{"phone_number_id":"$PNID"},"contacts":[{"profile":{"name":"Cli"},"wa_id":"$2"}],"messages":[{"from":"$2","id":"$3","timestamp":"1720000000","type":"text","text":{"body":"$4"}}]}}]}]}
JSON
  curl -sS -X POST "$API/api/webhooks/whatsapp" -H 'content-type: application/json' -H "x-hub-signature-256: $(sign "$1")" --data-binary @"$1" -o /dev/null; }

lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true; sleep 1
META_APP_SECRET="$APP_SECRET" META_WEBHOOK_VERIFY_TOKEN='v' AI_MAX_REPLIES_PER_MIN=2 NODE_ENV=development \
  node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!; trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT
UP=0; for i in $(seq 1 40); do curl -fsS "$API/health" >/dev/null 2>&1 && { UP=1; break; }; sleep 0.5; done
[ "$UP" = 1 ] && ok "API no ar (cap=2)" || { bad "API não subiu"; tail -20 "$TMP/api.log"; exit 1; }

TS=$(date +%s); PW='Test1234!secure'; PNID="PN_$TS"; WA="5511977770$TS"; WA=${WA:0:13}
curl -sS -c "$JAR" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"O\",\"companyName\":\"Imob\"}" >/dev/null
ORG=$(curl -sS -b "$JAR" "$API/api/organization" | jget '.id')
psql -c "INSERT INTO whatsapp_accounts (id,\"organizationId\",\"phoneNumberId\",\"wabaId\",\"phoneNumber\",\"displayName\",\"accessTokenEncrypted\",\"webhookVerifyToken\",status,\"createdAt\",\"updatedAt\") VALUES ('wa-$TS','$ORG','$PNID','W','+5511','Imob','enc:d','v','CONNECTED'::\"WhatsappStatus\",now(),now());" >/dev/null

echo "== 3 mensagens (cap=2) → no máximo 2 respostas da IA =="
inbound "$TMP/1.json" "$WA" "wamid.$TS.1" "oi 1"; sleep 1.5
LID=$(curl -sS -b "$JAR" "$API/api/leads?q=$WA" | jget '[0].id')
inbound "$TMP/2.json" "$WA" "wamid.$TS.2" "oi 2"; sleep 1.5
inbound "$TMP/3.json" "$WA" "wamid.$TS.3" "oi 3"; sleep 1.5
N=$(aicount "$LID")
echo "    respostas da IA: $N (esperado 2)"
[ "$N" = "2" ] && ok "IA respondeu no máximo o teto (2)" || bad "IA respondeu $N (esperava 2)"
# as 3 mensagens do cliente entraram
INB=$(curl -sS -b "$JAR" "$API/api/leads/$LID/messages" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(String(JSON.parse(s).filter(m=>m.direction==='INBOUND').length)))")
[ "$INB" = "3" ] && ok "as 3 mensagens do cliente foram registradas" || bad "inbound=$INB (esperava 3)"

echo ""; echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -30 "$TMP/api.log"; exit 0
