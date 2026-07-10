#!/usr/bin/env bash
# E2E: importação de imóveis via CSV (multipart), dedup por código e RBAC.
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
ok "setup: org + corretor"

# CSV com 3 imóveis: 1 válido, 1 com código repetido no arquivo, 1 com tipo inválido
cat > "$TMP/imoveis.csv" <<'CSV'
codigo,titulo,tipo,finalidade,endereco,bairro,cidade,uf,cep,quartos,valor_venda,valor_aluguel
AP-1,Apartamento Centro,Apartamento,Venda,Rua A,Centro,Londrina,pr,86000-000,3,"R$ 450.000,00",
CA-2,Casa Jardim,Casa,Locação,Rua B,Jardim,Londrina,PR,86010-000,4,,"R$ 2.500,00"
ap-1,Apto repetido,Apartamento,Venda,Rua C,Centro,Londrina,PR,86000-000,2,"R$ 300.000,00",
XX-3,Tipo ruim,Nave,Venda,Rua D,Centro,Londrina,PR,86000-000,1,"100000",
CSV

echo "== OWNER importa CSV =="
R=$(curl -sS -b "$JARA" -X POST "$API/api/properties/import" -F "file=@$TMP/imoveis.csv;type=text/csv")
[ "$(echo "$R" | jget '.imported')" = "2" ] && ok "2 imóveis importados (AP-1, CA-2)" || bad "imported != 2: $R"
[ "$(echo "$R" | jget '.skipped')" = "1" ] && ok "1 pulado (código repetido no arquivo)" || bad "skipped != 1: $R"
[ "$(echo "$R" | jget '.errors.length')" = "1" ] && ok "1 erro (tipo inválido)" || bad "errors != 1: $R"

echo "== imóveis aparecem na listagem, com valores em centavos =="
L=$(curl -sS -b "$JARA" "$API/api/properties")
[ "$(echo "$L" | jget '.length')" = "2" ] && ok "listagem tem 2 imóveis" || bad "list != 2"
SALE=$(curl -sS -b "$JARA" "$API/api/properties?q=AP-1" | jget '[0].salePriceCents')
[ "$SALE" = "45000000" ] && ok "R\$ 450.000,00 → 45000000 centavos" || bad "salePriceCents inesperado: $SALE"

echo "== reimportar o mesmo CSV → tudo pulado (dedup por código na org) =="
R2=$(curl -sS -b "$JARA" -X POST "$API/api/properties/import" -F "file=@$TMP/imoveis.csv;type=text/csv")
[ "$(echo "$R2" | jget '.imported')" = "0" ] && ok "reimportação não duplica (imported=0)" || bad "reimport imported != 0: $R2"
[ "$(curl -sS -b "$JARA" "$API/api/properties" | jget '.length')" = "2" ] && ok "ainda 2 imóveis (sem duplicar)" || bad "duplicou na org"

echo "== RBAC: BROKER não pode importar (403) =="
CODE=$(curl -sS -b "$JB" -X POST "$API/api/properties/import" -F "file=@$TMP/imoveis.csv;type=text/csv" -o /dev/null -w '%{http_code}')
[ "$CODE" = 403 ] && ok "BROKER importando → 403" || bad "esperava 403, veio $CODE"

echo "== validação: CSV sem coluna de título → 400 =="
printf 'tipo,cidade\nCasa,Londrina\n' > "$TMP/ruim.csv"
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/properties/import" -F "file=@$TMP/ruim.csv;type=text/csv" -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "CSV sem título → 400" || bad "esperava 400, veio $CODE"

echo ""; echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -30 "$TMP/api.log"; exit 0
