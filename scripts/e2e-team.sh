#!/usr/bin/env bash
# E2E: gestão de equipe via convite (segurança-crítico — toca o signup do auth).
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"
cd "$ROOT"
API=http://localhost:3001
TMP=$(mktemp -d)
JARA="$TMP/a.jar"; JARB="$TMP/b.jar"; JARC="$TMP/c.jar"; JARN="$TMP/n.jar"; JARE="$TMP/e.jar"
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }
jget(){ node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s)$1 ?? ''))}catch{process.stdout.write('')}})"; }
DBPW=$(grep '^DATABASE_URL' .env | sed -E 's#.*://[^:]+:([^@]+)@.*#\1#')
psql(){ docker exec -e PGPASSWORD="$DBPW" imobia-postgres psql -U imobia -d imobia -tA "$@"; }

lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true
sleep 1
NODE_ENV=development node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!
trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT
UP=0; for i in $(seq 1 40); do curl -fsS "$API/health" >/dev/null 2>&1 && { UP=1; break; }; sleep 0.5; done
[ "$UP" = 1 ] && ok "API no ar" || { bad "API não subiu"; tail -30 "$TMP/api.log"; echo "RESULT: PASS=$PASS FAIL=$FAIL"; exit 1; }

TS=$(date +%s); PW='Test1234!secure'
signup(){ curl -sS -c "$1" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "$2" -o "$TMP/su.json" -w '%{http_code}'; }

signup "$JARA" "{\"email\":\"ownerA+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner A\",\"companyName\":\"Imob A\"}" >/dev/null
signup "$JARC" "{\"email\":\"ownerC+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner C\",\"companyName\":\"Imob C\"}" >/dev/null
ORGA=$(curl -sS -b "$JARA" "$API/api/organization" | jget '.id')
ok "OWNER A e C criados (org A=$ORGA)"

echo "== A convida BROKER + valida regras de criação =="
INV=$(curl -sS -b "$JARA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"broker1+$TS@e2e.test\",\"role\":\"BROKER\"}")
TOK=$(echo "$INV" | jget '.token'); INVID=$(echo "$INV" | jget '.id')
[ -n "$TOK" ] && ok "convite criado (token gerado)" || bad "sem token: $INV"
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"x+$TS@e2e.test\",\"role\":\"OWNER\"}" -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "convidar como OWNER → 400" || bad "esperava 400, veio $CODE"

echo "== consulta pública do convite (tela de signup) =="
PUB=$(curl -sS "$API/api/invitations/$TOK")
[ "$(echo "$PUB" | jget '.valid')" = "true" ] && ok "convite válido" || bad "convite inválido: $PUB"
[ "$(echo "$PUB" | jget '.organizationName')" = "Imob A" ] && ok "nome da org exposto" || bad "org name inesperado"
[ "$(echo "$PUB" | jget '.role')" = "BROKER" ] && ok "role do convite = BROKER" || bad "role inesperado"

echo "== aceitação: signup com e-mail convidado entra na org A como BROKER =="
signup "$JARB" "{\"email\":\"broker1+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Broker Um\"}" >/dev/null
MEB=$(curl -sS -b "$JARB" "$API/api/me")
[ "$(echo "$MEB" | jget '.user.organizationId')" = "$ORGA" ] && ok "BROKER entrou na org A (não criou org nova)" || bad "org do broker inesperada: $MEB"
[ "$(echo "$MEB" | jget '.user.role')" = "BROKER" ] && ok "role aplicada = BROKER (sem escalonar)" || bad "role inesperada: $MEB"
BCOUNT=$(psql -c "SELECT count(*) FROM brokers WHERE \"organizationId\"='$ORGA';")
[ "$BCOUNT" = "1" ] && ok "perfil Broker criado no after-hook" || bad "esperava 1 broker, veio $BCOUNT"

echo "== single-use: convite some dos pendentes após aceito =="
PEND=$(curl -sS -b "$JARA" "$API/api/organization/invitations")
echo "$PEND" | grep -q "$TOK" && bad "convite ainda pendente após aceito" || ok "convite consumido (single-use)"
[ "$(curl -sS "$API/api/invitations/$TOK" | jget '.valid')" = "false" ] && ok "consulta pública agora inválida" || bad "convite ainda válido"

echo "== membros: A enxerga 2 membros =="
MEMB=$(curl -sS -b "$JARA" "$API/api/organization/members")
[ "$(echo "$MEMB" | jget '.length')" = "2" ] && ok "org A com 2 membros" || bad "membros != 2: $MEMB"

echo "== RBAC: BROKER não cria nem lista convites =="
CODE=$(curl -sS -b "$JARB" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"z+$TS@e2e.test\",\"role\":\"BROKER\"}" -o /dev/null -w '%{http_code}')
[ "$CODE" = 403 ] && ok "BROKER cria convite → 403" || bad "esperava 403, veio $CODE"
CODE=$(curl -sS -b "$JARB" "$API/api/organization/invitations" -o /dev/null -w '%{http_code}')
[ "$CODE" = 403 ] && ok "BROKER lista convites → 403" || bad "esperava 403, veio $CODE"
CODE=$(curl -sS -b "$JARB" "$API/api/organization/members" -o /dev/null -w '%{http_code}')
[ "$CODE" = 200 ] && ok "BROKER vê membros → 200 (leitura)" || bad "membros como broker veio $CODE"

echo "== e-mail NÃO convidado cria org própria (comportamento padrão preservado) =="
signup "$JARN" "{\"email\":\"novo+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Novo\",\"companyName\":\"Imob Nova\"}" >/dev/null
MEN=$(curl -sS -b "$JARN" "$API/api/me")
[ "$(echo "$MEN" | jget '.user.organizationId')" != "$ORGA" ] && ok "não-convidado NÃO entrou na org A" || bad "VAZAMENTO: entrou na org A"
[ "$(echo "$MEN" | jget '.user.role')" = "OWNER" ] && ok "não-convidado é OWNER da própria org" || bad "role inesperada: $MEN"

echo "== convite EXPIRADO não permite join (cria org própria) =="
curl -sS -b "$JARA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"broker2+$TS@e2e.test\",\"role\":\"BROKER\"}" >/dev/null
psql -c "UPDATE org_invitations SET \"expiresAt\"=now() - interval '1 day' WHERE email='broker2+$TS@e2e.test';" >/dev/null
[ "$(curl -sS "$API/api/invitations/$(psql -c "SELECT token FROM org_invitations WHERE email='broker2+$TS@e2e.test';")" | jget '.valid')" = "false" ] && ok "convite expirado → inválido" || bad "expirado ainda válido"
signup "$JARE" "{\"email\":\"broker2+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Broker Dois\"}" >/dev/null
MEE=$(curl -sS -b "$JARE" "$API/api/me")
[ "$(echo "$MEE" | jget '.user.organizationId')" != "$ORGA" ] && ok "expirado NÃO entrou na org A" || bad "VAZAMENTO via convite expirado"
[ "$(echo "$MEE" | jget '.user.role')" = "OWNER" ] && ok "expirado virou OWNER da própria org" || bad "role inesperada via expirado"

echo "== revogação cross-org: C não revoga convite de A =="
INV3=$(curl -sS -b "$JARA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"broker3+$TS@e2e.test\",\"role\":\"BROKER\"}" | jget '.id')
CODE=$(curl -sS -b "$JARC" -X DELETE "$API/api/organization/invitations/$INV3" -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "C revogando convite de A → 404 (isolamento)" || bad "esperava 404, veio $CODE"
CODE=$(curl -sS -b "$JARA" -X DELETE "$API/api/organization/invitations/$INV3" -o /dev/null -w '%{http_code}')
[ "$CODE" = 204 ] && ok "A revoga o próprio convite → 204" || bad "esperava 204, veio $CODE"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"
exit 0
