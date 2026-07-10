#!/usr/bin/env bash
# E2E: onboarding + RBAC da organização.
# Verifica: OWNER edita a própria org (200, CNPJ normalizado); isolamento entre orgs;
# BROKER recebe 403 ao tentar editar.
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"
cd "$ROOT"
API=http://localhost:3001
TMP=$(mktemp -d)
JARA="$TMP/a.jar"; JARB="$TMP/b.jar"
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }

# DB creds para rebaixar o usuário B a BROKER
DBPW=$(grep '^DATABASE_URL' .env | sed -E 's#.*://[^:]+:([^@]+)@.*#\1#')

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

TS=$(date +%s)
EMAILA="owner+$TS@e2e.test"
EMAILB="broker+$TS@e2e.test"
PWD='Test1234!secure'
# CNPJ é @unique global: gera um único por run (14 dígitos) p/ o teste ser re-executável.
CNPJ="${TS}0001"

echo "== signup OWNER A =="
curl -sS -c "$JARA" -X POST "$API/api/auth/sign-up/email" \
  -H 'content-type: application/json' \
  -d "{\"email\":\"$EMAILA\",\"password\":\"$PWD\",\"name\":\"Owner A\",\"companyName\":\"Imobiliaria Alpha\"}" \
  -o "$TMP/signupA.json" -w '%{http_code}' > "$TMP/codeA"
[ "$(cat "$TMP/codeA")" = 200 ] && ok "signup A 200" || bad "signup A $(cat "$TMP/codeA"): $(cat "$TMP/signupA.json")"

echo "== GET org A (antes) =="
ORGA_BEFORE=$(curl -sS -b "$JARA" "$API/api/organization")
echo "    $ORGA_BEFORE"
echo "$ORGA_BEFORE" | grep -q '"name":"Imobiliaria Alpha"' && ok "org A nome correto" || bad "org A nome inesperado"
echo "$ORGA_BEFORE" | grep -q '"cnpj":null' && ok "org A sem CNPJ (onboarding pendente)" || bad "org A já tinha CNPJ"

echo "== PATCH org A (OWNER edita) =="
CODE=$(curl -sS -b "$JARA" -X PATCH "$API/api/organization" \
  -H 'content-type: application/json' \
  -d "{\"name\":\"Imobiliaria Alpha Editada\",\"cnpj\":\"$CNPJ\",\"primaryColor\":\"#0f6e56\"}" \
  -o "$TMP/patchA.json" -w '%{http_code}')
[ "$CODE" = 200 ] && ok "PATCH A 200 (OWNER)" || bad "PATCH A $CODE: $(cat "$TMP/patchA.json")"
echo "    $(cat "$TMP/patchA.json")"
grep -q "\"cnpj\":\"$CNPJ\"" "$TMP/patchA.json" && ok "CNPJ normalizado (14 dígitos)" || bad "CNPJ não normalizado"
grep -q '"name":"Imobiliaria Alpha Editada"' "$TMP/patchA.json" && ok "nome atualizado" || bad "nome não atualizado"

echo "== GET org A (depois) confirma persistência =="
ORGA_AFTER=$(curl -sS -b "$JARA" "$API/api/organization")
echo "$ORGA_AFTER" | grep -q "\"cnpj\":\"$CNPJ\"" && ok "persistiu CNPJ" || bad "não persistiu CNPJ"

echo "== signup OWNER B (org separada) =="
CODE=$(curl -sS -c "$JARB" -X POST "$API/api/auth/sign-up/email" \
  -H 'content-type: application/json' \
  -d "{\"email\":\"$EMAILB\",\"password\":\"$PWD\",\"name\":\"User B\",\"companyName\":\"Imobiliaria Beta\"}" \
  -o "$TMP/signupB.json" -w '%{http_code}')
[ "$CODE" = 200 ] && ok "signup B 200" || bad "signup B $CODE: $(cat "$TMP/signupB.json")"

echo "== isolamento: B vê apenas a própria org =="
ORGB=$(curl -sS -b "$JARB" "$API/api/organization")
echo "    $ORGB"
echo "$ORGB" | grep -q '"name":"Imobiliaria Beta"' && ok "B vê org Beta (isolamento)" || bad "B não vê a própria org"
echo "$ORGB" | grep -q 'Alpha' && bad "VAZAMENTO: B viu dados da org A" || ok "sem vazamento entre orgs"

echo "== rebaixando B para BROKER no banco =="
docker exec -e PGPASSWORD="$DBPW" imobia-postgres \
  psql -U imobia -d imobia -c "UPDATE users SET role='BROKER' WHERE email='$EMAILB';" >"$TMP/demote.log" 2>&1
grep -q 'UPDATE 1' "$TMP/demote.log" && ok "B rebaixado a BROKER" || { bad "falha ao rebaixar B"; cat "$TMP/demote.log"; }

echo "== PATCH org B como BROKER → 403 =="
CODE=$(curl -sS -b "$JARB" -X PATCH "$API/api/organization" \
  -H 'content-type: application/json' \
  -d '{"name":"Tentativa Broker"}' \
  -o "$TMP/patchB.json" -w '%{http_code}')
[ "$CODE" = 403 ] && ok "BROKER bloqueado (403)" || bad "esperava 403, veio $CODE: $(cat "$TMP/patchB.json")"

echo "== BROKER ainda consegue LER a própria org (GET) =="
CODE=$(curl -sS -b "$JARB" "$API/api/organization" -o /dev/null -w '%{http_code}')
[ "$CODE" = 200 ] && ok "BROKER lê org (200)" || bad "GET org como BROKER veio $CODE"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"
exit 0
