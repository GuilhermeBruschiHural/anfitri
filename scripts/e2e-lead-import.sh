#!/usr/bin/env bash
# E2E: importação de leads via CSV.
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"
cd "$ROOT"
API=http://localhost:3001
TMP=$(mktemp -d)
JAR="$TMP/a.jar"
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
curl -sS -c "$JAR" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner\",\"companyName\":\"Imob Imp\"}" >/dev/null

cat > "$TMP/leads.csv" <<'CSV'
nome,telefone,email,origem
Ana Souza,11988880001,ana@x.com,site
Bruno Lima,abc,bruno@x.com,site
Ana Repetida,11988880001,a2@x.com,indicacao
Carla Dias,11988880002,,whatsapp
CSV

echo "== importar CSV =="
R=$(curl -sS -b "$JAR" -X POST "$API/api/leads/import" -F "file=@$TMP/leads.csv;type=text/csv")
echo "    $R"
[ "$(echo "$R" | jget '.imported')" = "2" ] && ok "imported=2 (Ana, Carla)" || bad "imported != 2"
[ "$(echo "$R" | jget '.skipped')" = "1" ] && ok "skipped=1 (telefone repetido)" || bad "skipped != 1"
[ "$(echo "$R" | jget '.errors.length')" = "1" ] && ok "errors=1 (telefone inválido)" || bad "errors != 1"
[ "$(echo "$R" | jget '.errors[0].line')" = "3" ] && ok "erro na linha 3 (Bruno)" || bad "linha do erro inesperada"

echo "== leads importados aparecem na listagem =="
L=$(curl -sS -b "$JAR" "$API/api/leads")
[ "$(echo "$L" | jget '.length')" = "2" ] && ok "2 leads no pipeline" || bad "qtde de leads != 2"
echo "$L" | grep -q '"phoneE164":"+5511988880001"' && ok "telefone normalizado p/ E.164" || bad "phoneE164 inesperado"

echo "== CSV sem coluna de telefone → 400 =="
printf 'nome,email\nXuxa,x@x.com\n' > "$TMP/bad.csv"
CODE=$(curl -sS -b "$JAR" -X POST "$API/api/leads/import" -F "file=@$TMP/bad.csv;type=text/csv" -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "sem coluna telefone → 400" || bad "esperava 400, veio $CODE"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"
exit 0
