import { randomBytes } from 'node:crypto';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { prisma } from '@imobia/database';
import { EvolutionAdminClient } from '@imobia/whatsapp';
import { ConfigService } from '../config/config.service';
import { EncryptionService } from '../crypto/encryption.service';

export type QrConnectResult = {
  qrcode: string | null; // data-URI (image/png;base64)
  pairingCode: string | null;
  instanceName: string;
};

export type ConnectionStatus =
  | { connected: true; phoneNumber: string; displayName: string }
  | { connected: false; state: string };

/**
 * Onboarding automático de WhatsApp via Evolution API (ADR-0004): cria a instância,
 * devolve o QR pro app, e detecta a conexão por POLLING (chamadas de saída — não
 * exige URL público). Ao conectar, finaliza a WhatsappAccount da org com o número
 * real. A org é resolvida SEMPRE server-side; a apikey da instância é criptografada.
 *
 * ⚠️ §11.1: canal Baileys (não oficial) — p/ teste/trial; produção reavaliar.
 */
@Injectable()
export class WhatsappProvisioningService {
  constructor(
    private readonly config: ConfigService,
    private readonly encryption: EncryptionService,
  ) {}

  private admin(): EvolutionAdminClient {
    const url = this.config.env.EVOLUTION_API_URL;
    const key = this.config.env.EVOLUTION_API_KEY;
    if (!url || !key) {
      throw new ServiceUnavailableException('Provisionamento Evolution não configurado.');
    }
    return new EvolutionAdminClient(url, key);
  }

  /** Cria (ou recria) a instância da org e devolve o QR para escanear. OWNER/ADMIN (guard). */
  async startQrConnect(organizationId: string): Promise<QrConnectResult> {
    const admin = this.admin();

    const existing = await prisma.whatsappAccount.findFirst({
      where: { organizationId },
      select: { id: true, phoneNumberId: true },
    });
    // Recomeço limpo: remove a instância anterior no Evolution (best-effort).
    if (existing) await admin.deleteInstance(existing.phoneNumberId);

    const instanceName = `imobia-${organizationId.slice(-8).toLowerCase()}-${randomBytes(3).toString('hex')}`;
    const webhook = this.webhookConfig();
    const created = await admin.createInstance(instanceName, webhook);
    // Garante o webhook também via set (algumas versões não o aplicam no create).
    if (webhook) await admin.setWebhook(created.instanceName, webhook);

    const accessTokenEncrypted = this.encryption.encrypt(created.apikey);
    const common = {
      phoneNumberId: created.instanceName,
      wabaId: 'evolution',
      phoneNumber: 'pendente',
      displayName: 'Conectando…',
      accessTokenEncrypted,
      webhookVerifyToken: this.config.env.EVOLUTION_WEBHOOK_TOKEN ?? randomBytes(16).toString('hex'),
      status: 'PENDING' as const,
      disconnectedAt: null,
    };
    if (existing) {
      await prisma.whatsappAccount.update({ where: { id: existing.id }, data: common });
    } else {
      await prisma.whatsappAccount.create({ data: { organizationId, ...common } });
    }

    return {
      qrcode: created.qrcodeBase64,
      pairingCode: created.pairingCode,
      instanceName: created.instanceName,
    };
  }

  /** Polling de status: se conectou, finaliza a conta com o número real. */
  async checkConnection(organizationId: string): Promise<ConnectionStatus> {
    const account = await prisma.whatsappAccount.findFirst({
      where: { organizationId },
      select: { id: true, phoneNumberId: true, phoneNumber: true, displayName: true, status: true },
    });
    if (!account) return { connected: false, state: 'no_account' };

    const info = await this.admin().fetchInfo(account.phoneNumberId);
    if (info.state === 'open' && info.number) {
      const phoneNumber = `+${info.number}`;
      const displayName = info.profileName ?? 'WhatsApp';
      if (account.status !== 'CONNECTED' || account.phoneNumber !== phoneNumber) {
        await prisma.whatsappAccount.update({
          where: { id: account.id },
          data: { status: 'CONNECTED', phoneNumber, displayName, disconnectedAt: null },
        });
      }
      return { connected: true, phoneNumber, displayName };
    }
    return { connected: false, state: info.state };
  }

  /** Webhook das mensagens recebidas — só configura se houver token + URL alcançável. */
  private webhookConfig(): { url: string; token: string } | undefined {
    const token = this.config.env.EVOLUTION_WEBHOOK_TOKEN;
    if (!token) return undefined;
    // Prefere a base PÚBLICA dedicada (túnel/deploy); cai no API_URL se não for localhost.
    const base = this.config.env.EVOLUTION_WEBHOOK_URL ?? this.config.env.API_URL;
    if (/localhost|127\.0\.0\.1/.test(base)) return undefined; // Evolution não alcançaria
    return { url: `${base.replace(/\/+$/, '')}/api/webhooks/whatsapp/evolution`, token };
  }
}
