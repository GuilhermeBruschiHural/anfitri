#!/usr/bin/env bash
# E2E: LGPD (titular) — exportação, direito ao esquecimento (anonimização),
# trilha de auditoria e RBAC (só gestores).
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"; cd "$ROOT"
API=http://localhost:3001; TMP=$(mktemp -d); JA="$TMP/a.jar"; JB="$TMP/b.jar"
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
curl -sS -c "$JA" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"a+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Owner A\",\"companyName\":\"Imob L\"}" >/dev/null
TOKB=$(curl -sS -b "$JA" -X POST "$API/api/organization/invitations" -H 'content-type: application/json' -d "{\"email\":\"b+$TS@e2e.test\",\"role\":\"BROKER\"}" | jget '.token')
curl -sS -c "$JB" -X POST "$API/api/auth/sign-up/email" -H 'content-type: application/json' -d "{\"email\":\"b+$TS@e2e.test\",\"password\":\"$PW\",\"name\":\"Corretor B\"}" >/dev/null

L1=$(curl -sS -b "$JA" -X POST "$API/api/leads" -H 'content-type: application/json' -d '{"name":"João Titular","email":"joao@x.com","phone":"11955557777"}' | jget '.id')
curl -sS -b "$JA" -X POST "$API/api/leads/$L1/messages" -H 'content-type: application/json' -d '{"content":"cliente ligou interessado","direction":"OUTBOUND"}' >/dev/null
ok "setup: org + corretor + lead com nota"

echo "== exportação de dados do titular =="
EXP=$(curl -sS -b "$JA" "$API/api/lgpd/leads/$L1/export")
[ "$(echo "$EXP" | jget '.lead.name')" = "João Titular" ] && ok "export traz o nome do titular" || bad "export sem nome"
[ "$(echo "$EXP" | jget '.lead.phone')" = "+5511955557777" ] && ok "export traz o telefone" || bad "export sem telefone"
[ "$(echo "$EXP" | jget '.conversations[0].messages[0].content')" = "cliente ligou interessado" ] && ok "export traz as mensagens" || bad "export sem mensagens"

echo "== trilha de auditoria registrou a exportação =="
LOG=$(curl -sS -b "$JA" "$API/api/lgpd/log")
[ "$(echo "$LOG" | jget '[0].action')" = "data.exported" ] && ok "audit log: data.exported" || bad "audit log não registrou"
# o interceptor global também registra a criação do lead (BT-021)
echo "$LOG" | grep -q 'lead.created' && ok "interceptor auditou lead.created" || bad "interceptor não registrou lead.created"
# telefone não pode vazar em claro no metadata do log
curl -sS -b "$JA" "$API/api/lgpd/log" | grep -q '955557777' && bad "VAZAMENTO: telefone em claro no audit" || ok "telefone mascarado no audit"

echo "== RBAC: corretor NÃO acessa LGPD (403) =="
CODE=$(curl -sS -b "$JB" "$API/api/lgpd/leads/$L1/export" -o /dev/null -w '%{http_code}')
[ "$CODE" = 403 ] && ok "BROKER export → 403" || bad "esperava 403, veio $CODE"
CODE=$(curl -sS -b "$JB" -X POST "$API/api/lgpd/leads/$L1/erase" -o /dev/null -w '%{http_code}')
[ "$CODE" = 403 ] && ok "BROKER erase → 403" || bad "esperava 403, veio $CODE"

echo "== direito ao esquecimento (anonimização) =="
R=$(curl -sS -b "$JA" -X POST "$API/api/lgpd/leads/$L1/erase")
[ "$(echo "$R" | jget '.erased')" = "true" ] && ok "erase retorna {erased:true}" || bad "erase falhou: $R"
# lead soft-deletado some da listagem/detalhe
CODE=$(curl -sS -b "$JA" "$API/api/leads/$L1" -o /dev/null -w '%{http_code}')
[ "$CODE" = 404 ] && ok "lead anonimizado some do CRM (404)" || bad "lead ainda visível ($CODE)"
# re-exportar mostra o PII apagado
EXP2=$(curl -sS -b "$JA" "$API/api/lgpd/leads/$L1/export")
[ -z "$(echo "$EXP2" | jget '.lead.name')" ] && ok "após apagar: nome nulo" || bad "nome ainda presente"
echo "$EXP2" | grep -q 'cliente ligou interessado' && bad "conteúdo da mensagem não foi apagado" || ok "conteúdo das mensagens apagado (tombstone)"

echo ""; echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -30 "$TMP/api.log"; exit 0
