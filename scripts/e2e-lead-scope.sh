#!/usr/bin/env bash
# E2E: visibilidade de leads por corretor (BROKER vê só os próprios — §1.3).
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"
cd "$ROOT"
API=http://localhost:3001
TMP=$(mktemp -d)
JARA="$TMP/a.jar"; JB1="$TMP/b1.jar"; JB2="$TMP/b2.jar"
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
inv(){ curl -sS -b "$JARA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "$1" >/dev/null; }
newlead(){ curl -sS -b "$1" -X POST "$API/api/leads" -H 'content-type: application/json' -d "$2" | jget '.id'; }

su "$JARA" "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner A\",\"companyName\":\"Imob A\"}"
inv "{\"email\":\"b1+$TS@e2e.test\",\"role\":\"BROKER\"}"
inv "{\"email\":\"b2+$TS@e2e.test\",\"role\":\"BROKER\"}"
su "$JB1" "{\"email\":\"b1+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Corretor Um\"}"
su "$JB2" "{\"email\":\"b2+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Corretor Dois\"}"
BRKS=$(curl -sS -b "$JARA" "$API/api/organization/brokers")
BRK1=$(echo "$BRKS" | jget '[0].id'); BRK2=$(echo "$BRKS" | jget '[1].id')
[ -n "$BRK1" ] && [ -n "$BRK2" ] && ok "2 corretores na org A" || bad "corretores: $BRKS"

echo "== OWNER cria leads: L1->B1, L2->B2, L3 sem dono =="
L1=$(newlead "$JARA" "{\"name\":\"L1\",\"phone\":\"11900000001\",\"brokerId\":\"$BRK1\"}")
L2=$(newlead "$JARA" "{\"name\":\"L2\",\"phone\":\"11900000002\",\"brokerId\":\"$BRK2\"}")
L3=$(newlead "$JARA" "{\"name\":\"L3\",\"phone\":\"11900000003\"}")
[ -n "$L1" ] && [ -n "$L2" ] && [ -n "$L3" ] && ok "3 leads criados" || bad "falha ao criar leads"

echo "== OWNER vê todos =="
[ "$(curl -sS -b "$JARA" "$API/api/leads" | jget '.length')" = "3" ] && ok "OWNER vê 3 leads" || bad "OWNER não viu 3"

echo "== BROKER 1 vê só o próprio (L1) =="
LB1=$(curl -sS -b "$JB1" "$API/api/leads")
[ "$(echo "$LB1" | jget '.length')" = "1" ] && ok "B1 vê 1 lead" || bad "B1 viu $(echo "$LB1" | jget '.length')"
[ "$(echo "$LB1" | jget '[0].id')" = "$L1" ] && ok "B1 vê exatamente o L1" || bad "B1 viu lead errado"
[ "$(curl -sS -b "$JB1" "$API/api/leads/$L2" -o /dev/null -w '%{http_code}')" = "404" ] && ok "B1 acessar L2 (de B2) → 404" || bad "B1 acessou L2"
[ "$(curl -sS -b "$JB1" "$API/api/leads/$L3" -o /dev/null -w '%{http_code}')" = "404" ] && ok "B1 acessar L3 (sem dono) → 404" || bad "B1 acessou L3"

echo "== BROKER cria lead já atribuído a si =="
LB1NEW=$(newlead "$JB1" "{\"name\":\"Meu\",\"phone\":\"11900000004\"}")
[ "$(curl -sS -b "$JB1" "$API/api/leads" | jget '.length')" = "2" ] && ok "B1 agora vê 2 (o criado entrou na carteira dele)" || bad "lead criado pelo broker não apareceu"

echo "== BROKER 2 vê só o próprio (L2) =="
[ "$(curl -sS -b "$JB2" "$API/api/leads" | jget '.length')" = "1" ] && ok "B2 vê 1 lead" || bad "B2 não viu 1"

echo "== BROKER não altera lead alheio =="
[ "$(curl -sS -b "$JB1" -X PATCH "$API/api/leads/$L2/stage" -H 'content-type: application/json' -d '{"stage":"WON"}' -o /dev/null -w '%{http_code}')" = "404" ] && ok "B1 mover L2 → 404" || bad "B1 moveu L2"
[ "$(curl -sS -b "$JB1" -X DELETE "$API/api/leads/$L2" -o /dev/null -w '%{http_code}')" = "404" ] && ok "B1 excluir L2 → 404" || bad "B1 excluiu L2"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"
exit 0
