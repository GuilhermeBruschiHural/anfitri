import { randomBytes } from 'node:crypto';
import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma, prisma } from '@imobia/database';
import type { ConnectWhatsappData } from '@imobia/shared';
import { ConfigService } from '../config/config.service';
import { EncryptionService } from '../crypto/encryption.service';

/** Conta WhatsApp exposta à UI — NUNCA inclui o access token. */
export type WhatsappAccountView = {
  id: string;
  phoneNumberId: string;
  wabaId: string;
  phoneNumber: string;
  displayName: string;
  status: string;
  connected: boolean;
} | null;

const VIEW_SELECT = {
  id: true,
  phoneNumberId: true,
  wabaId: true,
  phoneNumber: true,
  displayName: true,
  status: true,
} satisfies Prisma.WhatsappAccountSelect;

type Row = Prisma.WhatsappAccountGetPayload<{ select: typeof VIEW_SELECT }>;
const toView = (row: Row): NonNullable<WhatsappAccountView> => ({
  ...row,
  connected: row.status === 'CONNECTED',
});

@Injectable()
export class WhatsappAccountService {
  constructor(
    private readonly config: ConfigService,
    private readonly encryption: EncryptionService,
  ) {}

  /** Conta da organização (sem o token). MVP: uma conta por org. */
  async get(organizationId: string): Promise<WhatsappAccountView> {
    const row = await prisma.whatsappAccount.findFirst({
      where: { organizationId },
      select: VIEW_SELECT,
    });
    return row ? toView(row) : null;
  }

  /** Conecta/atualiza a conta (token criptografado). Só OWNER/ADMIN (guard). */
  async connect(
    organizationId: string,
    data: ConnectWhatsappData,
  ): Promise<NonNullable<WhatsappAccountView>> {
    const accessTokenEncrypted = this.encryption.encrypt(data.accessToken);
    const webhookVerifyToken =
      this.config.env.META_WEBHOOK_VERIFY_TOKEN ?? randomBytes(16).toString('hex');

    const existing = await prisma.whatsappAccount.findFirst({
      where: { organizationId },
      select: { id: true },
    });

    try {
      if (existing) {
        const updated = await prisma.whatsappAccount.update({
          where: { id: existing.id },
          data: {
            phoneNumberId: data.phoneNumberId,
            wabaId: data.wabaId,
            phoneNumber: data.phoneNumber,
            displayName: data.displayName,
            accessTokenEncrypted,
            webhookVerifyToken,
            status: 'CONNECTED',
            disconnectedAt: null,
          },
          select: VIEW_SELECT,
        });
        return toView(updated);
      }
      const created = await prisma.whatsappAccount.create({
        data: {
          organizationId,
          phoneNumberId: data.phoneNumberId,
          wabaId: data.wabaId,
          phoneNumber: data.phoneNumber,
          displayName: data.displayName,
          accessTokenEncrypted,
          webhookVerifyToken,
          status: 'CONNECTED',
        },
        select: VIEW_SELECT,
      });
      return toView(created);
    } catch (err) {
      // phoneNumberId é único global: já pertence a outra organização.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Este número já está conectado a outra conta.');
      }
      throw err;
    }
  }

  /** Desconecta a conta (mantém o registro; para de atender). `false` se não há conta. */
  async disconnect(organizationId: string): Promise<boolean> {
    const existing = await prisma.whatsappAccount.findFirst({
      where: { organizationId },
      select: { id: true },
    });
    if (!existing) return false;
    await prisma.whatsappAccount.update({
      where: { id: existing.id },
      data: { status: 'DISCONNECTED', disconnectedAt: new Date() },
    });
    return true;
  }
}
