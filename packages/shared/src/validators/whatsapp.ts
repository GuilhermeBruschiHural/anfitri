import { z } from 'zod';

/**
 * Conexão de uma conta do WhatsApp Cloud API à imobiliária. O `accessToken` é
 * criptografado (AES-256-GCM) antes de ir ao banco e NUNCA é devolvido pela API.
 */
export const connectWhatsappSchema = z.object({
  phoneNumberId: z.string().trim().min(1, 'Informe o Phone Number ID'),
  wabaId: z.string().trim().min(1, 'Informe o WABA ID'),
  phoneNumber: z.string().trim().min(1, 'Informe o número exibido'),
  displayName: z.string().trim().min(1, 'Informe o nome de exibição').max(120),
  accessToken: z.string().trim().min(10, 'Token de acesso inválido'),
});

export type ConnectWhatsappData = z.output<typeof connectWhatsappSchema>;
