import type { Metadata } from 'next';
import { LegalPage } from '../_components/legal-page';

export const metadata: Metadata = { title: 'Política de privacidade — Anfitri' };

export default function PrivacidadePage() {
  return (
    <LegalPage title="Política de privacidade">
      <p>
        A política de privacidade da Anfitri está em elaboração. Ela detalhará quais dados pessoais
        são tratados, com quais finalidades e bases legais, por quanto tempo são retidos, com quais
        operadores são compartilhados e como exercer os direitos do titular previstos na LGPD.
      </p>
      <p>
        Para solicitações relativas aos seus dados, consulte a página{' '}
        <a href="/lgpd">LGPD</a>.
      </p>
    </LegalPage>
  );
}
