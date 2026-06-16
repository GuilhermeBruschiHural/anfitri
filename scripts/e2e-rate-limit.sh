#!/usr/bin/env bash
# E2E: rate limiting (BT-011).
# Verifica: ponte de auth (/api/auth/*) limita a 20/min por IP (429 com msg PT);
# /health é isento (@SkipThrottle); fluxo autenticado normal não é bloqueado.
set -u
ROOT="/Users/guilherme/Desktop/ImobIA/imobia"
cd "$ROOT"
API=http://localhost:3001
TMP=$(mktemp -d)
JAR="$TMP/a.jar"
PASS=0; FAIL=0
ok(){ echo "  ✓ $1"; PASS=$((PASS+1)); }
bad(){ echo "  ✗ $1"; FAIL=$((FAIL+1)); }

echo "== limpando porta 3001 =="
lsof -ti tcp:3001 | xargs kill -9 2>/dev/null || true
sleep 1

echo "== subindo API =="
NODE_ENV=development node --env-file=.env apps/api/dist/main.js >"$TMP/api.log" 2>&1 &
APIPID=$!
trap 'kill -9 $APIPID 2>/dev/null; rm -rf "$TMP"' EXIT

echo "== aguardando health =="
UP=0
for i in $(seq 1 40); do
  if curl -fsS "$API/health" >/dev/null 2>&1; then UP=1; break; fi
  sleep 0.5
done
[ "$UP" = 1 ] && ok "API no ar" || { bad "API não subiu"; tail -30 "$TMP/api.log"; echo "RESULT: PASS=$PASS FAIL=$FAIL"; exit 1; }

TS=$(date +%s)
EMAIL="rl+$TS@e2e.test"; PWD='Test1234!secure'

echo "== fluxo normal: signup + GET org (não pode ser bloqueado) =="
CODE=$(curl -sS -c "$JAR" -X POST "$API/api/auth/sign-up/email" \
  -H 'content-type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PWD\",\"name\":\"RL\",\"companyName\":\"Imob RL\"}" \
  -o "$TMP/signup.json" -w '%{http_code}')
[ "$CODE" = 200 ] && ok "signup 200" || bad "signup $CODE: $(cat "$TMP/signup.json")"
CODE=$(curl -sS -b "$JAR" "$API/api/organization" -o /dev/null -w '%{http_code}')
[ "$CODE" = 200 ] && ok "GET /api/organization 200 (throttler não bloqueia uso normal)" || bad "GET org $CODE"

echo "== health isento: 30 hits, todos 200 =="
HBAD=0
for i in $(seq 1 30); do
  c=$(curl -sS "$API/health" -o /dev/null -w '%{http_code}')
  [ "$c" = 200 ] || HBAD=$((HBAD+1))
done
[ "$HBAD" = 0 ] && ok "/health 30/30 = 200 (@SkipThrottle)" || bad "/health teve $HBAD respostas != 200"

echo "== auth brute-force: martelando GET /api/auth/get-session =="
GOT200=0; GOT429=0; BODY429=""
for i in $(seq 1 30); do
  c=$(curl -sS "$API/api/auth/get-session" -o "$TMP/r.json" -w '%{http_code}')
  if [ "$c" = 429 ]; then GOT429=$((GOT429+1)); BODY429=$(cat "$TMP/r.json"); else GOT200=$((GOT200+1)); fi
done
echo "    não-429: $GOT200 | 429: $GOT429"
[ "$GOT200" -ge 1 ] && ok "requests iniciais passam (limite não é zero)" || bad "nenhuma request passou"
[ "$GOT429" -ge 1 ] && ok "auth limitado: $GOT429 requests receberam 429" || bad "rate limit de auth não disparou"
echo "$BODY429" | grep -q 'Muitas requisições' && ok "429 traz mensagem PT amigável" || bad "429 sem a mensagem esperada: $BODY429"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" = 0 ] || tail -40 "$TMP/api.log"
exit 0
