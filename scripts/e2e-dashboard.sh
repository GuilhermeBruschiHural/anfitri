#!/usr/bin/env bash
# E2E: Dashboard de Visão Geral (BI) — confere que os agregados refletem os dados.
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
curl -sS -c "$JAR" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner\",\"companyName\":\"Imob Dash\"}" >/dev/null

echo "== dashboard inicial zerado =="
D0=$(curl -sS -b "$JAR" "$API/api/dashboard")
[ "$(echo "$D0" | jget '.leads.total')" = "0" ] && ok "leads.total=0" || bad "esperava 0: $D0"
[ "$(echo "$D0" | jget '.leads.conversionRate')" = "0" ] && ok "conversionRate=0" || bad "conversionRate inesperado"
[ "$(echo "$D0" | jget '.documents.total')" = "0" ] && ok "documents.total=0" || bad "documents inesperado"

echo "== popular dados (2 leads + 1 doc) =="
L1=$(curl -sS -b "$JAR" -X POST "$API/api/leads" -H 'content-type: application/json' -d '{"name":"L1","phone":"11990000001","source":"site"}' | jget '.id')
curl -sS -b "$JAR" -X POST "$API/api/leads" -H 'content-type: application/json' -d '{"name":"L2","phone":"11990000002","source":"site"}' >/dev/null
curl -sS -b "$JAR" -X PATCH "$API/api/leads/$L1/stage" -H 'content-type: application/json' -d '{"stage":"WON"}' >/dev/null
ok "2 leads criados, 1 movido p/ WON"
printf '%%PDF-1.4 dash\n' > "$TMP/d.pdf"
curl -sS -b "$JAR" -X POST "$API/api/documents" -F 'title=Doc Dash' -F 'category=OTHER' -F "file=@$TMP/d.pdf;type=application/pdf" >/dev/null
ok "1 documento enviado"

echo "== dashboard reflete os dados =="
D=$(curl -sS -b "$JAR" "$API/api/dashboard")
echo "    $D"
[ "$(echo "$D" | jget '.leads.total')" = "2" ] && ok "leads.total=2" || bad "leads.total != 2"
[ "$(echo "$D" | jget '.leads.won')" = "1" ] && ok "leads.won=1" || bad "won != 1"
[ "$(echo "$D" | jget '.leads.byStage.WON')" = "1" ] && ok "byStage.WON=1" || bad "byStage.WON != 1"
[ "$(echo "$D" | jget '.leads.conversionRate')" = "0.5" ] && ok "conversionRate=0.5" || bad "conversionRate != 0.5"
[ "$(echo "$D" | jget '.leads.topSources[0].source')" = "site" ] && ok "topSources[0]=site" || bad "topSources inesperado"
[ "$(echo "$D" | jget '.leads.topSources[0].count')" = "2" ] && ok "site count=2" || bad "site count != 2"
[ "$(echo "$D" | jget '.documents.total')" = "1" ] && ok "documents.total=1" || bad "documents != 1"
[ "$(echo "$D" | jget '.properties.total')" = "0" ] && ok "properties.total=0" || bad "properties != 0"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"
exit 0
