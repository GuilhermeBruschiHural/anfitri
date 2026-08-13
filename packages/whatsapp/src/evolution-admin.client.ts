/**
 * Cliente ADMIN da Evolution API (v2) — usado no ONBOARDING automático: cria a
 * instância, obtém o QR Code, consulta o estado da conexão e o número conectado.
 * Usa a apikey GLOBAL do servidor (não a da instância). Direcionado à Evolution
 * v2 (ex.: 2.3.x). Ver ADR-0004.
 */

export type CreatedInstance = {
  instanceName: string;
  /** apikey própria da instância (hash) — guardada (criptografada) para os envios. */
  apikey: string;
  /** QR em data-URI (image/png;base64) para exibir no app. Pode ser null se já conectando. */
  qrcodeBase64: string | null;
  pairingCode: string | null;
};

export type InstanceState = 'open' | 'connecting' | 'close' | 'refused' | 'unknown';

export type InstanceInfo = {
  state: InstanceState;
  /** Número conectado (só dígitos, E.164 sem '+') quando `state === 'open'`. */
  number: string | null;
  profileName: string | null;
};

export type EvolutionWebhookConfig = { url: string; token: string };

export class EvolutionAdminClient {
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
  ) {}

  private url(path: string): string {
    return `${this.baseUrl.replace(/\/+$/, '')}${path}`;
  }
  private headers(): Record<string, string> {
    return { apikey: this.apiKey, 'content-type': 'application/json' };
  }

  /** Cria uma instância Baileys com QR. `webhook` (opcional) recebe as mensagens depois. */
  async createInstance(
    instanceName: string,
    webhook?: EvolutionWebhookConfig,
  ): Promise<CreatedInstance> {
    const body: Record<string, unknown> = {
      instanceName,
      integration: 'WHATSAPP-BAILEYS',
      qrcode: true,
    };
    if (webhook) {
      body.webhook = {
        url: `${webhook.url}?token=${encodeURIComponent(webhook.token)}`,
        byEvents: false,
        base64: false,
        events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE'],
      };
    }
    const res = await fetch(this.url('/instance/create'), {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Falha ao criar instância Evolution (${res.status}): ${detail.slice(0, 200)}`);
    }
    const d = (await res.json()) as {
      instance?: { instanceName?: string };
      hash?: string | { apikey?: string };
      qrcode?: { base64?: string; pairingCode?: string; code?: string };
    };
    const apikey = typeof d.hash === 'string' ? d.hash : (d.hash?.apikey ?? '');
    return {
      instanceName: d.instance?.instanceName ?? instanceName,
      apikey,
      qrcodeBase64: d.qrcode?.base64 ?? null,
      pairingCode: d.qrcode?.pairingCode ?? d.qrcode?.code ?? null,
    };
  }

  /** (Re)configura o webhook das mensagens de uma instância (v2). Idempotente. */
  async setWebhook(instanceName: string, webhook: EvolutionWebhookConfig): Promise<void> {
    const body = {
      webhook: {
        enabled: true,
        url: `${webhook.url}?token=${encodeURIComponent(webhook.token)}`,
        byEvents: false,
        base64: false,
        events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE'],
      },
    };
    await fetch(this.url(`/webhook/set/${encodeURIComponent(instanceName)}`), {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    }).catch(() => undefined);
  }

  /** QR atual (para refresh enquanto o cliente não escaneou). */
  async getQrCode(instanceName: string): Promise<{ base64: string | null; pairingCode: string | null }> {
    const res = await fetch(this.url(`/instance/connect/${encodeURIComponent(instanceName)}`), {
      headers: this.headers(),
    });
    if (!res.ok) return { base64: null, pairingCode: null };
    const d = (await res.json()) as { base64?: string; pairingCode?: string; code?: string };
    return { base64: d.base64 ?? null, pairingCode: d.pairingCode ?? d.code ?? null };
  }

  async connectionState(instanceName: string): Promise<InstanceState> {
    const res = await fetch(this.url(`/instance/connectionState/${encodeURIComponent(instanceName)}`), {
      headers: this.headers(),
    });
    if (!res.ok) return 'unknown';
    const d = (await res.json()) as { instance?: { state?: string }; state?: string };
    return (d.instance?.state ?? d.state ?? 'unknown') as InstanceState;
  }

  /** Estado + número conectado (via fetchInstances). Usado ao detectar `open`. */
  async fetchInfo(instanceName: string): Promise<InstanceInfo> {
    const res = await fetch(
      this.url(`/instance/fetchInstances?instanceName=${encodeURIComponent(instanceName)}`),
      { headers: this.headers() },
    );
    if (!res.ok) return { state: 'unknown', number: null, profileName: null };
    const d = (await res.json()) as unknown;
    const item = (Array.isArray(d) ? d[0] : d) as
      | { connectionStatus?: string; ownerJid?: string; number?: string; profileName?: string }
      | undefined;
    if (!item) return { state: 'unknown', number: null, profileName: null };
    const jidNumber = item.ownerJid ? item.ownerJid.split('@')[0]!.replace(/\D/g, '') : null;
    return {
      state: (item.connectionStatus ?? 'unknown') as InstanceState,
      number: item.number ?? jidNumber,
      profileName: item.profileName ?? null,
    };
  }

  async deleteInstance(instanceName: string): Promise<void> {
    await fetch(this.url(`/instance/delete/${encodeURIComponent(instanceName)}`), {
      method: 'DELETE',
      headers: this.headers(),
    }).catch(() => undefined);
  }

  async logoutInstance(instanceName: string): Promise<void> {
    await fetch(this.url(`/instance/logout/${encodeURIComponent(instanceName)}`), {
      method: 'DELETE',
      headers: this.headers(),
    }).catch(() => undefined);
  }
}
