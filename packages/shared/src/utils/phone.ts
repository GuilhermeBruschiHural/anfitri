/**
 * Utilitários de telefone no padrão E.164 (ex: +5511999999999).
 *
 * O foco do MVP é o Brasil (DDI 55), mas a normalização aceita números que já
 * vêm com DDI. Mascaramento é obrigatório em logs por LGPD (architecture.md §8).
 */

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

export function onlyDigits(value: string): string {
  return value.replace(/\D+/g, '');
}

/**
 * Normaliza um telefone para E.164. Retorna `null` se não for possível.
 *
 * - Números locais (10 ou 11 dígitos: DDD + número) recebem o DDI informado.
 * - Números com 12-15 dígitos são considerados já internacionais.
 */
export function toE164(raw: string, countryCode = '55'): string | null {
  if (!raw) return null;
  let digits = onlyDigits(raw);
  if (!digits) return null;

  // Prefixo internacional discado (00) → remove.
  if (digits.startsWith('00')) digits = digits.slice(2);

  // Número local brasileiro (DDD + 8/9 dígitos) → prefixa o DDI.
  if (digits.length === 10 || digits.length === 11) {
    digits = `${countryCode}${digits}`;
  }

  const candidate = `+${digits}`;
  return isValidE164(candidate) ? candidate : null;
}

export function isValidE164(value: string): boolean {
  return E164_REGEX.test(value);
}

/**
 * Mascara um número E.164 para logs: mantém DDI+DDD e os 4 últimos dígitos.
 * Ex: +5511999990000 → +5511***0000
 */
export function maskPhoneE164(value: string): string {
  const digits = onlyDigits(value);
  if (digits.length < 8) return '+***';
  const head = digits.slice(0, 4);
  const tail = digits.slice(-4);
  return `+${head}***${tail}`;
}
