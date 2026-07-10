#!/usr/bin/env bash
# E2E: histórico de conversas (notas manuais) + escopo por corretor.
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"; cd "$ROOT"
API=http://localhost:3001; TMP=$(mktemp -d); JARA="$TMP/a.jar"; JB="$TMP/b.jar"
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
curl -sS -c "$JARA" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner A\",\"companyName\":\"Imob A\"}" >/dev/null
TOK=$(curl -sS -b "$JARA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"b+$TS@e2e.test\",\"role\":\"BROKER\"}" | jget '.token')
curl -sS -c "$JB" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"b+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Corretor\"}" >/dev/null
BRK=$(curl -sS -b "$JARA" "$API/api/organization/brokers" | jget '[0].id')
L1=$(curl -sS -b "$JARA" -X POST "$API/api/leads" -H 'content-type: application/json' -d "{\"name\":\"Cli1\",\"phone\":\"11944440001\",\"brokerId\":\"$BRK\"}" | jget '.id')
L2=$(curl -sS -b "$JARA" -X POST "$API/api/leads" -H 'content-type: application/json' -d '{"name":"Cli2","phone":"11944440002"}' | jget '.id')
ok "setup: org, corretor, 2 leads (L1 do corretor, L2 sem dono)"

echo "== OWNER registra nota e lê o histórico =="
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/leads/$L1/messages" -H 'content-type: application/json' -d '{"content":"Liguei, cliente quer 3 quartos","direction":"OUTBOUND"}' -o "$TMP/n.json" -w '%{http_code}')
[ "$CODE" = 201 ] && ok "POST nota 201" || bad "nota veio $CODE: $(cat "$TMP/n.json")"
T=$(curl -sS -b "$JARA" "$API/api/leads/$L1/messages")
[ "$(echo "$T" | jget '.length')" = "1" ] && ok "timeline com 1 item" || bad "timeline != 1"
[ "$(echo "$T" | jget '[0].authorName')" = "Owner A" ] && ok "autor da nota preenchido" || bad "autor inesperado"
[ "$(echo "$T" | jget '[0].channel')" = "INTERNAL" ] && ok "canal INTERNAL" || bad "canal inesperado"

echo "== validação: conteúdo vazio → 400 =="
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/leads/$L1/messages" -H 'content-type: application/json' -d '{"content":"  "}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "conteúdo vazio → 400" || bad "esperava 400, veio $CODE"

echo "== BROKER: nota no próprio lead, bloqueio no alheio =="
CODE=$(curl -sS -b "$JB" -X POST "$API/api/leads/$L1/messages" -H 'content-type: application/json' -d '{"content":"Visita agendada","direction":"OUTBOUND"}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 201 ] && ok "BROKER registra nota no lead dele (201)" || bad "broker nota veio $CODE"
[ "$(curl -sS -b "$JB" "$API/api/leads/$L1/messages" | jget '.length')" = "2" ] && ok "BROKER vê o histórico do lead dele (2 itens)" || bad "broker timeline != 2"
CODE=$(curl -sS -b "$JB" "$API/api/leads/$L2/messages" -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "BROKER lê histórico de lead alheio → 404" || bad "esperava 404, veio $CODE"
CODE=$(curl -sS -b "$JB" -X POST "$API/api/leads/$L2/messages" -H 'content-type: application/json' -d '{"content":"x"}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "BROKER registra nota em lead alheio → 404" || bad "esperava 404, veio $CODE"

echo "== Atendimento (handover IA↔humano) =="
A=$(curl -sS -b "$JARA" "$API/api/leads/$L1/attendance")
[ "$(echo "$A" | jget '.hasWhatsapp')" = "false" ] && ok "attendance: sem WhatsApp → hasWhatsapp=false" || bad "hasWhatsapp inesperado: $A"
[ "$(echo "$A" | jget '.handoverToHuman')" = "false" ] && ok "attendance: IA atende por padrão" || bad "handoverToHuman inesperado"
CODE=$(curl -sS -b "$JARA" -X PATCH "$API/api/leads/$L1/handover" -H 'content-type: application/json' -d '{"handover":true}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "handover sem conversa de WhatsApp → 404" || bad "esperava 404, veio $CODE"
CODE=$(curl -sS -b "$JARA" -X PATCH "$API/api/leads/$L1/handover" -H 'content-type: application/json' -d '{"handover":"sim"}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "handover com corpo inválido → 400" || bad "esperava 400, veio $CODE"
CODE=$(curl -sS -b "$JB" "$API/api/leads/$L2/attendance" -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "BROKER lê atendimento de lead alheio → 404" || bad "esperava 404, veio $CODE"

echo "== Pipeline: campo handoverToHuman + filtro attention=handover =="
LST=$(curl -sS -b "$JARA" "$API/api/leads")
[ "$(echo "$LST" | jget '[0].handoverToHuman')" = "false" ] && ok "lead sem WhatsApp → handoverToHuman=false no pipeline" || bad "handoverToHuman ausente/inesperado"
[ "$(curl -sS -b "$JARA" "$API/api/leads?attention=handover" | jget '.length')" = "0" ] && ok "filtro attention=handover sem escalados → vazio" || bad "attention filtrou errado"

echo ""; echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -30 "$TMP/api.log"; exit 0
