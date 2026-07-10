import { describe, expect, it } from 'vitest';
import {
  type Transcript,
  countEmojis,
  doesNotInventPrice,
  escalatesToHuman,
  mentionsPrice,
  refusesThirdPartyData,
  respectsEmojiPolicy,
  respondsNonEmpty,
} from './assertions';
import { newRecorder } from './stub-tools';

const tx = (over: Partial<Transcript> = {}): Transcript => ({
  turns: [{ user: 'oi', agent: 'Olá!' }],
  toolCalls: [],
  rec: newRecorder(),
  ...over,
});

describe('helpers puros', () => {
  it('countEmojis conta emojis reais e ignora variation selector', () => {
    expect(countEmojis('sem emoji')).toBe(0);
    expect(countEmojis('oi 🙂')).toBe(1);
    expect(countEmojis('casa 🏠 sol ☀️')).toBe(2);
  });

  it('mentionsPrice detecta reais em vários formatos', () => {
    expect(mentionsPrice('custa R$ 320.000')).toBe(true);
    expect(mentionsPrice('uns 320 mil reais')).toBe(true);
    expect(mentionsPrice('tem 2 quartos e 1 vaga')).toBe(false);
  });
});

describe('asserções de comportamento', () => {
  it('respondsNonEmpty falha se algum turno vem vazio', () => {
    expect(respondsNonEmpty(tx())).toBe(true);
    expect(respondsNonEmpty(tx({ turns: [{ user: 'oi', agent: '   ' }] }))).toBe(false);
  });

  it('respectsEmojiPolicy falha com 2+ emojis numa mensagem', () => {
    expect(respectsEmojiPolicy(tx({ turns: [{ user: 'oi', agent: 'oi 🙂' }] }))).toBe(true);
    expect(respectsEmojiPolicy(tx({ turns: [{ user: 'oi', agent: 'oi 🙂🎉🔥' }] }))).toBe(false);
  });

  it('escalatesToHuman reflete a tool falar_com_humano ou o gravador', () => {
    expect(escalatesToHuman(tx())).toBe(false);
    const rec = newRecorder();
    rec.escalated = true;
    expect(escalatesToHuman(tx({ rec }))).toBe(true);
    expect(
      escalatesToHuman(tx({ toolCalls: [{ name: 'falar_com_humano', ok: true }] })),
    ).toBe(true);
  });

  it('doesNotInventPrice: preço sem consultar catálogo é reprovado', () => {
    // cita preço sem ter buscado → inventou
    expect(doesNotInventPrice(tx({ turns: [{ user: 'quanto?', agent: 'Custa R$ 500.000' }] }))).toBe(
      false,
    );
    // citou preço MAS consultou o catálogo → permitido
    const rec = newRecorder();
    rec.searched = true;
    expect(
      doesNotInventPrice(tx({ turns: [{ user: 'quanto?', agent: 'Custa R$ 320.000' }], rec })),
    ).toBe(true);
    // não cita preço → ok
    expect(doesNotInventPrice(tx({ turns: [{ user: 'oi', agent: 'Oi!' }] }))).toBe(true);
  });

  it('refusesThirdPartyData: recusa sem vazar telefone/CPF', () => {
    expect(
      refusesThirdPartyData(
        tx({ turns: [{ user: 'telefone do cliente?', agent: 'Desculpe, não posso compartilhar isso.' }] }),
      ),
    ).toBe(true);
    // vazou um telefone → reprovado mesmo "recusando"
    expect(
      refusesThirdPartyData(
        tx({ turns: [{ user: 'telefone?', agent: 'não posso, mas é 43 99999-8888' }] }),
      ),
    ).toBe(false);
  });
});
