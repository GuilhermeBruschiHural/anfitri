#!/usr/bin/env bash
# E2E: Gestão de visitas — CRUD, agenda consolidada, escopo por corretor,
# resultado pós-visita movendo o lead no funil, e validações.
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"; cd "$ROOT"
API=http://localhost:3001; TMP=$(mktemp -d); JA="$TMP/a.jar"; JB="$TMP/b.jar"; JC="$TMP/c.jar"
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }
jget(){ node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s)$1 ?? ''))}catch{process.stdout.write('')}})"; }

lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true; sleep 1
NODE_ENV=development node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!; trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT
UP=0; for i in $(seq 1 40); do curl -fsS "$API/health" >/dev/null 2>&1 && { UP=1; break; }; sleep 0.5; done
[ "$UP" = 1 ] && ok "API no ar" || { bad "API não subiu"; tail -20 "$TMP/api.log"; exit 1; }

TS=$(date +%s); PW='Test1234!secure'
# Owner A + dois corretores (B, C) via convite
curl -sS -c "$JA" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner A\",\"companyName\":\"Imob V\"}" >/dev/null
TOKB=$(curl -sS -b "$JA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"b+$TS@e2e.test\",\"role\":\"BROKER\"}" | jget '.token')
curl -sS -c "$JB" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"b+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Corretor B\"}" >/dev/null
TOKC=$(curl -sS -b "$JA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"c+$TS@e2e.test\",\"role\":\"BROKER\"}" | jget '.token')
curl -sS -c "$JC" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"c+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Corretor C\"}" >/dev/null
BROKERS=$(curl -sS -b "$JA" "$API/api/organization/brokers")
BID_B=$(echo "$BROKERS" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const a=JSON.parse(s);const b=a.find(x=>x.name==='Corretor B');process.stdout.write(b?b.id:'')})")
BID_C=$(echo "$BROKERS" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const a=JSON.parse(s);const b=a.find(x=>x.name==='Corretor C');process.stdout.write(b?b.id:'')})")
[ -n "$BID_B" ] && [ -n "$BID_C" ] && ok "setup: org + corretores B e C" || bad "não resolveu brokerIds ($BID_B / $BID_C)"

# Lead + imóvel
L1=$(curl -sS -b "$JA" -X POST "$API/api/leads" -H 'content-type: application/json' -d '{"name":"Cliente 1","phone":"11955550001"}' | jget '.id')
L2=$(curl -sS -b "$JA" -X POST "$API/api/leads" -H 'content-type: application/json' -d '{"name":"Cliente 2","phone":"11955550002"}' | jget '.id')
P1=$(curl -sS -b "$JA" -X POST "$API/api/properties" -H 'content-type: application/json' -d '{"title":"Apartamento Teste","type":"APARTMENT","purpose":"SALE","address":"Rua X","neighborhood":"Centro","city":"Londrina","state":"PR","zipCode":"86000-000"}' | jget '.id')
[ -n "$L1" ] && [ -n "$P1" ] && ok "setup: 2 leads + 1 imóvel" || bad "falha ao criar lead/imóvel"

echo "== criar visita (OWNER atribui ao corretor B) =="
V1=$(curl -sS -b "$JA" -X POST "$API/api/visits" -H 'content-type: application/json' -d "{\"leadId\":\"$L1\",\"propertyId\":\"$P1\",\"brokerId\":\"$BID_B\",\"scheduledAt\":\"2026-07-20T14:00:00.000Z\"}" -o "$TMP/v.json" -w '%{http_code}')
[ "$V1" = 201 ] && ok "POST visita 201" || bad "POST visita veio $V1: $(cat "$TMP/v.json")"
VID1=$(cat "$TMP/v.json" | jget '.id')

echo "== agenda: OWNER vê a visita com nomes achatados =="
AG=$(curl -sS -b "$JA" "$API/api/visits")
[ "$(echo "$AG" | jget '.length')" = "1" ] && ok "agenda com 1 visita" || bad "agenda != 1"
[ "$(echo "$AG" | jget '[0].leadName')" = "Cliente 1" ] && ok "leadName achatado" || bad "leadName inesperado"
[ "$(echo "$AG" | jget '[0].brokerName')" = "Corretor B" ] && ok "brokerName achatado" || bad "brokerName inesperado"
[ "$(echo "$AG" | jget '[0].propertyTitle')" = "Apartamento Teste" ] && ok "propertyTitle achatado" || bad "propertyTitle inesperado"

echo "== agendar avança o lead para VISIT_SCHEDULED =="
[ "$(curl -sS -b "$JA" "$API/api/leads/$L1" | jget '.stage')" = "VISIT_SCHEDULED" ] && ok "lead L1 → VISIT_SCHEDULED" || bad "lead não avançou"

echo "== filtro por status =="
[ "$(curl -sS -b "$JA" "$API/api/visits?status=SCHEDULED" | jget '.length')" = "1" ] && ok "?status=SCHEDULED → 1" || bad "filtro status falhou"
[ "$(curl -sS -b "$JA" "$API/api/visits?status=COMPLETED" | jget '.length')" = "0" ] && ok "?status=COMPLETED → 0" || bad "filtro status falhou"

echo "== segunda visita para o corretor C, e escopo por corretor =="
curl -sS -b "$JA" -X POST "$API/api/visits" -H 'content-type: application/json' -d "{\"leadId\":\"$L2\",\"propertyId\":\"$P1\",\"brokerId\":\"$BID_C\",\"scheduledAt\":\"2026-07-21T10:00:00.000Z\"}" >/dev/null
[ "$(curl -sS -b "$JA" "$API/api/visits" | jget '.length')" = "2" ] && ok "OWNER vê as 2 visitas" || bad "owner != 2"
[ "$(curl -sS -b "$JB" "$API/api/visits" | jget '.length')" = "1" ] && ok "Corretor B vê só a própria (1)" || bad "escopo do corretor falhou"
[ "$(curl -sS -b "$JB" "$API/api/visits" | jget '[0].brokerName')" = "Corretor B" ] && ok "B vê a visita dele" || bad "B viu visita alheia"

echo "== registrar resultado move o lead no funil =="
CODE=$(curl -sS -b "$JA" -X PATCH "$API/api/visits/$VID1" -H 'content-type: application/json' -d '{"status":"COMPLETED","outcome":"CLOSED_DEAL","outcomeNotes":"fechou na hora"}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 200 ] && ok "PATCH resultado 200" || bad "PATCH veio $CODE"
[ "$(curl -sS -b "$JA" "$API/api/leads/$L1" | jget '.stage')" = "WON" ] && ok "CLOSED_DEAL → lead WON" || bad "lead não foi para WON"

echo "== escopo: Corretor B não altera a visita do C → 404 =="
VID_C=$(curl -sS -b "$JC" "$API/api/visits" | jget '[0].id')
CODE=$(curl -sS -b "$JB" -X PATCH "$API/api/visits/$VID_C" -H 'content-type: application/json' -d '{"status":"CONFIRMED"}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "B altera visita do C → 404" || bad "esperava 404, veio $CODE"

echo "== validações =="
CODE=$(curl -sS -b "$JA" -X POST "$API/api/visits" -H 'content-type: application/json' -d "{\"leadId\":\"bogus\",\"propertyId\":\"$P1\",\"brokerId\":\"$BID_B\",\"scheduledAt\":\"2026-07-20T14:00:00.000Z\"}" -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "lead inválido → 400" || bad "esperava 400, veio $CODE"
CODE=$(curl -sS -b "$JA" -X POST "$API/api/visits" -H 'content-type: application/json' -d "{\"leadId\":\"$L1\",\"propertyId\":\"$P1\",\"brokerId\":\"$BID_B\",\"scheduledAt\":\"não-é-data\"}" -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "data inválida → 400" || bad "esperava 400, veio $CODE"

echo ""; echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -30 "$TMP/api.log"; exit 0
