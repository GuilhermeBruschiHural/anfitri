import type { Metadata } from 'next';
import { LegalPage } from '../_components/legal-page';

export const metadata: Metadata = { title: 'Termos de uso — Anfitri' };

export default function TermosPage() {
  return (
    <LegalPage title="Termos de uso">
      <p>
        Os termos de uso da plataforma Anfitri estão em elaboração. Eles cobrirão, entre outros
        pontos: objeto do serviço, planos e cobrança, responsabilidades das partes, política de
        cancelamento e direito de arrependimento (CDC), e limitações de uso.
      </p>
      <p>
        Enquanto a versão final não é publicada, fale com{' '}
        <a href="mailto:contato@anfitri.com.br">contato@anfitri.com.br</a>.
      </p>
    </LegalPage>
  );
}
