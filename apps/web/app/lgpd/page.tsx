import type { Metadata } from 'next';
import { LegalPage } from '../_components/legal-page';

export const metadata: Metadata = { title: 'LGPD — Direitos do titular — Anfitri' };

export default function LgpdPage() {
  return (
    <LegalPage title="LGPD — Direitos do titular de dados">
      <p>
        Nos termos da Lei nº 13.709/2018 (LGPD), você pode solicitar acesso, correção, exclusão,
        portabilidade e revogação de consentimento sobre seus dados pessoais. O canal automatizado
        de atendimento ao titular está em construção.
      </p>
      <p>
        Por ora, envie sua solicitação para{' '}
        <a href="mailto:dpo@anfitri.com.br">dpo@anfitri.com.br</a> informando o tipo de pedido. O
        prazo de resposta seguirá o previsto em lei.
      </p>
    </LegalPage>
  );
}
