#!/usr/bin/env bash
# E2E: atribuição de lead a corretor + filtro por corretor + anti cross-tenant.
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"
cd "$ROOT"
API=http://localhost:3001
TMP=$(mktemp -d)
JARA="$TMP/a.jar"; JARB="$TMP/b.jar"; JARC="$TMP/c.jar"
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }
jget(){ node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s)$1 ?? ''))}catch{process.stdout.write('')}})"; }

lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true
sleep 1
NODE_ENV=development node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!
trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT
UP=0; for i in $(seq 1 40); do curl -fsS "$API/health" >/dev/null 2>&1 && { UP=1; break; }; sleep 0.5; done
[ "$UP" = 1 ] && ok "API no ar" || { bad "API não subiu"; tail -30 "$TMP/api.log"; echo "RESULT: PASS=$PASS FAIL=$FAIL"; exit 1; }

TS=$(date +%s); PW='Test1234!secure'
su(){ curl -sS -c "$1" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "$2" >/dev/null; }
su "$JARA" "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner A\",\"companyName\":\"Imob A\"}"
su "$JARC" "{\"email\":\"c+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner C\",\"companyName\":\"Imob C\"}"

echo "== A convida e o corretor aceita (cria perfil Broker) =="
TOK=$(curl -sS -b "$JARA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"brk+$TS@e2e.test\",\"role\":\"BROKER\"}" | jget '.token')
su "$JARB" "{\"email\":\"brk+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Corretor Um\"}"
BRK=$(curl -sS -b "$JARA" "$API/api/organization/brokers")
BRKID=$(echo "$BRK" | jget '[0].id')
[ -n "$BRKID" ] && ok "corretor disponível p/ atribuição ($BRKID)" || bad "sem corretor: $BRK"
[ "$(echo "$BRK" | jget '[0].name')" = "Corretor Um" ] && ok "nome do corretor correto" || bad "nome inesperado"

echo "== atribuir lead ao corretor =="
LID=$(curl -sS -b "$JARA" -X POST "$API/api/leads" -H 'content-type: application/json' -d '{"name":"Cliente","phone":"11977770001"}' | jget '.id')
CODE=$(curl -sS -b "$JARA" -X PATCH "$API/api/leads/$LID" -H 'content-type: application/json' -d "{\"brokerId\":\"$BRKID\"}" -o /dev/null -w '%{http_code}')
[ "$CODE" = 200 ] && ok "PATCH atribui corretor (200)" || bad "atribuição veio $CODE"
[ "$(curl -sS -b "$JARA" "$API/api/leads/$LID" | jget '.brokerName')" = "Corretor Um" ] && ok "lead mostra brokerName" || bad "brokerName não refletiu"

echo "== filtro por corretor =="
[ "$(curl -sS -b "$JARA" "$API/api/leads?brokerId=$BRKID" | jget '.length')" = "1" ] && ok "filtro brokerId traz o lead" || bad "filtro não trouxe 1"
[ "$(curl -sS -b "$JARA" "$API/api/leads?brokerId=naoexiste" | jget '.length')" = "0" ] && ok "filtro por corretor inexistente → vazio" || bad "filtro inválido não vazio"

echo "== anti cross-tenant: C não atribui corretor da org A =="
LIDC=$(curl -sS -b "$JARC" -X POST "$API/api/leads" -H 'content-type: application/json' -d '{"name":"Cli C","phone":"11966660001"}' | jget '.id')
CODE=$(curl -sS -b "$JARC" -X PATCH "$API/api/leads/$LIDC" -H 'content-type: application/json' -d "{\"brokerId\":\"$BRKID\"}" -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "corretor de outra org → 400" || bad "esperava 400, veio $CODE"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"
exit 0
