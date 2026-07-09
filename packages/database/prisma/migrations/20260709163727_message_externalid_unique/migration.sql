-- Idempotência do webhook: externalId (wamid) passa a ser único (nulos múltiplos permitidos).
DROP INDEX "messages_externalId_idx";
CREATE UNIQUE INDEX "messages_externalId_key" ON "messages"("externalId");
