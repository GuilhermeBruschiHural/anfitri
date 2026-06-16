#!/usr/bin/env bash
# E2E: Módulo 3 — Documentos (upload R2 + download + RBAC leitura + isolamento).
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
DBPW=$(grep '^DATABASE_URL' .env | sed -E 's#.*://[^:]+:([^@]+)@.*#\1#')

echo "== limpando porta 3001 =="
lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true
sleep 1

echo "== subindo API =="
NODE_ENV=development node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!
trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT

UP=0
for i in $(seq 1 40); do curl -fsS "$API/health" >/dev/null 2>&1 && { UP=1; break; }; sleep 0.5; done
[ "$UP" = 1 ] && ok "API no ar" || { bad "API não subiu"; tail -30 "$TMP/api.log"; echo "RESULT: PASS=$PASS FAIL=$FAIL"; exit 1; }

TS=$(date +%s); PW='Test1234!secure'
curl -sS -c "$JARA" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner A\",\"companyName\":\"Imob A\"}" >/dev/null
curl -sS -c "$JARB" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"b+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner B\",\"companyName\":\"Imob B\"}" >/dev/null
curl -sS -c "$JARC" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"c+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Broker C\",\"companyName\":\"Imob C\"}" >/dev/null
ORGA=$(curl -sS -b "$JARA" "$API/api/organization" | jget '.id')
[ -n "$ORGA" ] && ok "org A criada ($ORGA)" || bad "sem org A"

# Move o usuário C para a org A como BROKER (para testar leitura x escrita)
docker exec -e PGPASSWORD="$DBPW" imobia-postgres psql -U imobia -d imobia \
  -c "UPDATE users SET role='BROKER', \"organizationId\"='$ORGA' WHERE email='c+$TS@e2e.test';" >"$TMP/move.log" 2>&1
grep -q 'UPDATE 1' "$TMP/move.log" && ok "C virou BROKER na org A" || { bad "falha ao mover C"; cat "$TMP/move.log"; }

# arquivo de teste
printf '%%PDF-1.4 teste imobia\n' > "$TMP/contrato.pdf"

echo "== upload (OWNER A) =="
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/documents" \
  -F 'title=Contrato Locacao 101' -F 'category=CONTRACT' -F 'description=teste' \
  -F "file=@$TMP/contrato.pdf;type=application/pdf" -o "$TMP/up.json" -w '%{http_code}')
[ "$CODE" = 201 ] && ok "POST /api/documents 201" || bad "upload $CODE: $(cat "$TMP/up.json")"
DOCID=$(cat "$TMP/up.json" | jget '.id')
[ -n "$DOCID" ] && ok "doc id retornado ($DOCID)" || bad "sem id"

echo "== listar (A) =="
curl -sS -b "$JARA" "$API/api/documents" -o "$TMP/list.json"
grep -q 'Contrato Locacao 101' "$TMP/list.json" && ok "documento aparece na listagem" || bad "não listou: $(cat "$TMP/list.json")"
grep -q '"uploadedByName":"Owner A"' "$TMP/list.json" && ok "uploadedByName preenchido" || bad "uploadedByName ausente"

echo "== download (A) → 302 assinado =="
CODE=$(curl -sS -b "$JARA" "$API/api/documents/$DOCID/download" -o /dev/null -w '%{http_code}')
[ "$CODE" = 302 ] && ok "download redireciona (302)" || bad "download $CODE"

echo "== validações =="
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/documents" -F 'title=Bad' -F "file=@$TMP/contrato.pdf;type=application/x-msdownload" -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "MIME não suportado → 400" || bad "esperava 400, veio $CODE"
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/documents" -F 'title=Sem arquivo' -F 'category=OTHER' -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "sem arquivo → 400" || bad "esperava 400, veio $CODE"

echo "== RBAC: BROKER (C) lê mas não escreve =="
LISTC=$(curl -sS -b "$JARC" "$API/api/documents")
echo "$LISTC" | grep -q 'Contrato Locacao 101' && ok "BROKER lê o acervo (leitura liberada)" || bad "BROKER não viu o acervo: $LISTC"
CODE=$(curl -sS -b "$JARC" "$API/api/documents/$DOCID/download" -o /dev/null -w '%{http_code}')
[ "$CODE" = 302 ] && ok "BROKER baixa documento (302)" || bad "BROKER download $CODE"
CODE=$(curl -sS -b "$JARC" -X POST "$API/api/documents" -F 'title=Hack' -F "file=@$TMP/contrato.pdf;type=application/pdf" -o /dev/null -w '%{http_code}')
[ "$CODE" = 403 ] && ok "BROKER upload bloqueado (403)" || bad "esperava 403, veio $CODE"
CODE=$(curl -sS -b "$JARC" -X DELETE "$API/api/documents/$DOCID" -o /dev/null -w '%{http_code}')
[ "$CODE" = 403 ] && ok "BROKER delete bloqueado (403)" || bad "esperava 403, veio $CODE"

echo "== isolamento: org B não acessa doc de A =="
CODE=$(curl -sS -b "$JARB" "$API/api/documents/$DOCID" -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "B acessando doc de A → 404" || bad "esperava 404, veio $CODE"
LISTB=$(curl -sS -b "$JARB" "$API/api/documents")
[ "$LISTB" = "[]" ] && ok "B vê acervo vazio (isolamento)" || bad "B viu docs: $LISTB"

echo "== exclusão (OWNER A) =="
CODE=$(curl -sS -b "$JARA" -X DELETE "$API/api/documents/$DOCID" -o /dev/null -w '%{http_code}')
[ "$CODE" = 204 ] && ok "DELETE 204" || bad "delete $CODE"
CODE=$(curl -sS -b "$JARA" "$API/api/documents/$DOCID/download" -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "download some após exclusão (404)" || bad "esperava 404, veio $CODE"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"
exit 0
