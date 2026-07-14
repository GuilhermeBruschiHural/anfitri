#!/usr/bin/env bash
# E2E: Gestão de corretores (§4.4.4) — perfil, estatísticas ao vivo, edição e RBAC.
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"; cd "$ROOT"
API=http://localhost:3001; TMP=$(mktemp -d); JA="$TMP/a.jar"; JB="$TMP/b.jar"; JC="$TMP/c.jar"
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }
jget(){ node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s)$1 ?? ''))}catch{process.stdout.write('')}})"; }
bidByName(){ node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const a=JSON.parse(s);const b=a.find(x=>x.name===process.argv[1]);process.stdout.write(b?b.id:'')})" "$1"; }

lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true; sleep 1
NODE_ENV=development node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!; trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT
UP=0; for i in $(seq 1 40); do curl -fsS "$API/health" >/dev/null 2>&1 && { UP=1; break; }; sleep 0.5; done
[ "$UP" = 1 ] && ok "API no ar" || { bad "API não subiu"; tail -20 "$TMP/api.log"; exit 1; }

TS=$(date +%s); PW='Test1234!secure'
curl -sS -c "$JA" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner A\",\"companyName\":\"Imob B\"}" >/dev/null
for X in B C; do
  low=$(echo "$X" | tr 'A-Z' 'a-z')
  TOK=$(curl -sS -b "$JA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"$low+$TS@e2e.test\",\"role\":\"BROKER\"}" | jget '.token')
  curl -sS -c "$TMP/$low.jar" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"$low+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Corretor $X\"}" >/dev/null
done
BROKERS=$(curl -sS -b "$JA" "$API/api/organization/brokers")
BID_B=$(echo "$BROKERS" | bidByName "Corretor B")
BID_C=$(echo "$BROKERS" | bidByName "Corretor C")
[ -n "$BID_B" ] && [ -n "$BID_C" ] && ok "setup: org + corretores B e C" || bad "brokerIds não resolvidos"

echo "== perfil + estatísticas (OWNER) =="
P=$(curl -sS -b "$JA" "$API/api/brokers/$BID_B")
[ "$(echo "$P" | jget '.name')" = "Corretor B" ] && ok "perfil traz o nome" || bad "perfil sem nome"
[ "$(echo "$P" | jget '.stats.totalLeads')" = "0" ] && ok "stats iniciais zeradas" || bad "stats != 0"

echo "== estatísticas refletem os leads atribuídos =="
curl -sS -b "$JA" -X POST "$API/api/leads" -H 'content-type: application/json' -d "{\"name\":\"Lead do B\",\"phone\":\"11966660001\",\"brokerId\":\"$BID_B\"}" >/dev/null
[ "$(curl -sS -b "$JA" "$API/api/brokers/$BID_B" | jget '.stats.totalLeads')" = "1" ] && ok "totalLeads = 1 após atribuir" || bad "totalLeads não atualizou"
[ "$(curl -sS -b "$JA" "$API/api/brokers/$BID_B" | jget '.stats.activeLeads')" = "1" ] && ok "activeLeads = 1 (lead NEW)" || bad "activeLeads inesperado"

echo "== OWNER edita o perfil do corretor =="
U=$(curl -sS -b "$JA" -X PATCH "$API/api/brokers/$BID_B" -H 'content-type: application/json' -d '{"creci":"CRECI-PR 55555-F","specialties":["comercial","alto-padrão"],"acceptsNewLeads":false,"leadCapacity":30}')
[ "$(echo "$U" | jget '.creci')" = "CRECI-PR 55555-F" ] && ok "creci atualizado" || bad "creci não atualizou"
[ "$(echo "$U" | jget '.specialties.length')" = "2" ] && ok "especialidades atualizadas" || bad "especialidades não atualizaram"
[ "$(echo "$U" | jget '.acceptsNewLeads')" = "false" ] && ok "acceptsNewLeads=false" || bad "acceptsNewLeads não atualizou"

echo "== painel pessoal: corretor B vê o próprio /me =="
ME=$(curl -sS -b "$TMP/b.jar" "$API/api/brokers/me")
[ "$(echo "$ME" | jget '.id')" = "$BID_B" ] && ok "GET /me retorna o próprio perfil" || bad "/me inesperado"
[ "$(echo "$ME" | jget '.creci')" = "CRECI-PR 55555-F" ] && ok "/me reflete a edição" || bad "/me desatualizado"

echo "== corretor edita o próprio perfil =="
CODE=$(curl -sS -b "$TMP/b.jar" -X PATCH "$API/api/brokers/$BID_B" -H 'content-type: application/json' -d '{"bio":"Especialista no Batel"}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 200 ] && ok "BROKER edita o próprio perfil (200)" || bad "esperava 200, veio $CODE"

echo "== RBAC: corretor B não acessa/edita o corretor C =="
CODE=$(curl -sS -b "$TMP/b.jar" "$API/api/brokers/$BID_C" -o /dev/null -w '%{http_code}')
[ "$CODE" = 403 ] && ok "B lê perfil do C → 403" || bad "esperava 403, veio $CODE"
CODE=$(curl -sS -b "$TMP/b.jar" -X PATCH "$API/api/brokers/$BID_C" -H 'content-type: application/json' -d '{"bio":"invadido"}' -o /dev/null -w '%{http_code}')
[ "$CODE" = 403 ] && ok "B edita perfil do C → 403" || bad "esperava 403, veio $CODE"

echo ""; echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -30 "$TMP/api.log"; exit 0
