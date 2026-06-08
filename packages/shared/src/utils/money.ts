/**
 * Utilitários monetários. Valores são sempre armazenados em centavos (inteiros)
 * e formatados para BRL apenas na borda de apresentação.
 */

const BRL_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

/** Formata centavos como moeda brasileira. Ex: 185000000 → "R$ 1.850.000,00". */
export function centsToBRL(cents: number | bigint): string {
  const asNumber = typeof cents === 'bigint' ? Number(cents) : cents;
  return BRL_FORMATTER.format(asNumber / 100);
}

/**
 * Converte um valor em reais (string "R$ 1.850.000,00" / "1.850.000,00" ou número)
 * para centavos inteiros. Retorna `null` quando não consegue interpretar.
 */
export function brlToCents(value: string | number): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.round(value * 100) : null;
  }

  const cleaned = value
    .replace(/\s/g, '')
    .replace(/R\$/i, '')
    .replace(/\./g, '')
    .replace(',', '.');

  if (cleaned === '' || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;

  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : null;
}
