-- Anfitri - Extensões PostgreSQL necessárias
-- Executado automaticamente na primeira subida do container

CREATE EXTENSION IF NOT EXISTS vector;       -- pgvector para embeddings
CREATE EXTENSION IF NOT EXISTS pg_trgm;      -- busca fuzzy / similaridade de texto
CREATE EXTENSION IF NOT EXISTS unaccent;     -- normalização (busca "São Paulo" achar "Sao Paulo")
CREATE EXTENSION IF NOT EXISTS pgcrypto;     -- criptografia em colunas
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";  -- UUIDs se precisar
