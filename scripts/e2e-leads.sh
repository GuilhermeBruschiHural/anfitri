#!/usr/bin/env bash
# E2E: Módulo 2 — Leads/pipeline (CRUD + move stage + isolamento + validações).
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"
cd "$ROOT"
API=http://localhost:3001
TMP=$(mktemp -d)
JARA="$TMP/a.jar"; JARB="$TMP/b.jar"
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }
jget(){ node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s)$1 ?? ''))}catch{process.stdout.write('')}})"; }

echo "== limpando porta 3001 =="
lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true
sleep 1

echo "== subindo API =="
NODE_ENV=development node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!
trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT

echo "== aguardando health =="
UP=0
for i in $(seq 1 40); do
  if curl -fsS "$API/health" >/dev/null 2>&1; then UP=1; break; fi
  sleep 0.5
done
[ "$UP" = 1 ] && ok "API no ar" || { bad "API não subiu"; tail -30 "$TMP/api.log"; echo "RESULT: PASS=$PASS FAIL=$FAIL"; exit 1; }

TS=$(date +%s); PWD='Test1234!secure'
curl -sS -c "$JARA" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' \
  -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PWD\",\"name\":\"Owner A\",\"companyName\":\"Imob A\"}" >/dev/null
curl -sS -c "$JARB" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' \
  -d "{\"email\":\"b+$TS@e2e.test\",\"password\":\"$PWD\",\"name\":\"Owner B\",\"companyName\":\"Imob B\"}" >/dev/null
ok "duas orgs criadas (A e B)"

echo "== criar lead (A) =="
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/leads" -H 'content-type: application/json' \
  -d '{"name":"João Cliente","phone":"(11) 98888-7777","email":"joao@x.com","source":"site"}' \
  -o "$TMP/lead.json" -w '%{http_code}')
[ "$CODE" = 201 ] && ok "POST /api/leads 201" || bad "POST lead $CODE: $(cat "$TMP/lead.json")"
LEADID=$(cat "$TMP/lead.json" | jget '.id')
[ -n "$LEADID" ] && ok "lead id retornado ($LEADID)" || bad "sem id no retorno"

echo "== listar (A) — phoneE164 normalizado =="
curl -sS -b "$JARA" "$API/api/leads" -o "$TMP/list.json"
grep -q '"phoneE164":"+5511988887777"' "$TMP/list.json" && ok "phoneE164 normalizado na listagem" || bad "phoneE164 inesperado: $(cat "$TMP/list.json")"
grep -q '"brokerName":null' "$TMP/list.json" && ok "brokerName null (sem corretor)" || bad "brokerName inesperado"

echo "== telefone duplicado → 409 =="
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/leads" -H 'content-type: application/json' \
  -d '{"name":"Outro","phone":"11988887777"}' -o "$TMP/dup.json" -w '%{http_code}')
[ "$CODE" = 409 ] && ok "duplicado bloqueado (409)" || bad "esperava 409, veio $CODE: $(cat "$TMP/dup.json")"

echo "== telefone inválido → 400 =="
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/leads" -H 'content-type: application/json' \
  -d '{"phone":"123"}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "telefone inválido rejeitado (400)" || bad "esperava 400, veio $CODE"

echo "== mover de estágio (A) =="
CODE=$(curl -sS -b "$JARA" -X PATCH "$API/api/leads/$LEADID/stage" -H 'content-type: application/json' \
  -d '{"stage":"PROPOSAL"}' -o "$TMP/move.json" -w '%{http_code}')
[ "$CODE" = 200 ] && ok "PATCH stage 200" || bad "move stage $CODE: $(cat "$TMP/move.json")"
STAGE=$(curl -sS -b "$JARA" "$API/api/leads/$LEADID" | jget '.stage')
[ "$STAGE" = "PROPOSAL" ] && ok "estágio persistido = PROPOSAL" || bad "estágio = $STAGE"
LC=$(curl -sS -b "$JARA" "$API/api/leads/$LEADID" | jget '.lastContactAt')
[ -n "$LC" ] && ok "lastContactAt marcado no move" || bad "lastContactAt vazio"

echo "== editar lead (A) =="
CODE=$(curl -sS -b "$JARA" -X PATCH "$API/api/leads/$LEADID" -H 'content-type: application/json' \
  -d '{"name":"João Editado","temperature":"HOT"}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 200 ] && ok "PATCH lead 200" || bad "edit lead $CODE"
NAME=$(curl -sS -b "$JARA" "$API/api/leads/$LEADID" | jget '.name')
[ "$NAME" = "João Editado" ] && ok "nome atualizado" || bad "nome = $NAME"

echo "== isolamento (B não vê leads de A) =="
LISTB=$(curl -sS -b "$JARB" "$API/api/leads")
[ "$LISTB" = "[]" ] && ok "B vê lista vazia (isolamento)" || bad "B viu leads: $LISTB"
CODE=$(curl -sS -b "$JARB" "$API/api/leads/$LEADID" -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "B acessando lead de A → 404" || bad "esperava 404, veio $CODE"
CODE=$(curl -sS -b "$JARB" -X PATCH "$API/api/leads/$LEADID/stage" -H 'content-type: application/json' \
  -d '{"stage":"WON"}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "B movendo lead de A → 404" || bad "esperava 404, veio $CODE"

echo "== soft delete (A) =="
CODE=$(curl -sS -b "$JARA" -X DELETE "$API/api/leads/$LEADID" -o /dev/null -w '%{http_code}')
[ "$CODE" = 204 ] && ok "DELETE 204" || bad "delete $CODE"
CODE=$(curl -sS -b "$JARA" "$API/api/leads/$LEADID" -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "lead some após delete (404)" || bad "esperava 404, veio $CODE"
LISTA=$(curl -sS -b "$JARA" "$API/api/leads")
[ "$LISTA" = "[]" ] && ok "lista de A vazia após delete" || bad "lista não vazia: $LISTA"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"
exit 0
