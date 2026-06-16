#!/usr/bin/env bash
# E2E: vínculo de documento a lead + filtro + anti cross-tenant.
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"; cd "$ROOT"
API=http://localhost:3001; TMP=$(mktemp -d); JARA="$TMP/a.jar"; JARC="$TMP/c.jar"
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
curl -sS -c "$JARA" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"A\",\"companyName\":\"Imob A\"}" >/dev/null
curl -sS -c "$JARC" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"c+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"C\",\"companyName\":\"Imob C\"}" >/dev/null
LID=$(curl -sS -b "$JARA" -X POST "$API/api/leads" -H 'content-type: application/json' -d '{"name":"Cli","phone":"11955550001"}' | jget '.id')
LIDC=$(curl -sS -b "$JARC" -X POST "$API/api/leads" -H 'content-type: application/json' -d '{"name":"CliC","phone":"11955559999"}' | jget '.id')
printf '%%PDF-1.4 link\n' > "$TMP/d.pdf"

echo "== upload vinculado ao lead =="
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/documents" -F 'title=RG do cliente' -F 'category=IDENTITY' -F "leadId=$LID" -F "file=@$TMP/d.pdf;type=application/pdf" -o /dev/null -w '%{http_code}')
[ "$CODE" = 201 ] && ok "doc vinculado ao lead (201)" || bad "upload vinculado veio $CODE"

echo "== filtro por leadId =="
[ "$(curl -sS -b "$JARA" "$API/api/documents?leadId=$LID" | jget '.length')" = "1" ] && ok "filtro leadId traz o doc" || bad "filtro leadId não trouxe 1"
[ "$(curl -sS -b "$JARA" "$API/api/documents?leadId=naoexiste" | jget '.length')" = "0" ] && ok "leadId inexistente → vazio" || bad "filtro inválido não vazio"

echo "== anti cross-tenant: A não vincula a lead da org C =="
CODE=$(curl -sS -b "$JARA" -X POST "$API/api/documents" -F 'title=x' -F "leadId=$LIDC" -F "file=@$TMP/d.pdf;type=application/pdf" -o /dev/null -w '%{http_code}')
[ "$CODE" = 400 ] && ok "lead de outra org → 400" || bad "esperava 400, veio $CODE"

echo ""; echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -30 "$TMP/api.log"; exit 0
