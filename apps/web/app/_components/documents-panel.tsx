import { DOCUMENT_CATEGORY_LABEL } from '@imobia/shared';
import { serverApiGet } from '../lib/api-server';
import { DocumentDeleteButton } from './document-delete-button';
import { DocumentUpload } from './document-upload';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type DocRow = {
  id: string;
  category: string;
  title: string;
  fileName: string;
  sizeBytes: number;
};

function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Painel de documentos vinculados a um imóvel ou lead (async server component).
 * Lista + (para OWNER/ADMIN) upload já vinculado e exclusão.
 */
export async function DocumentsPanel({
  propertyId,
  leadId,
  canManage,
}: {
  propertyId?: string;
  leadId?: string;
  canManage: boolean;
}) {
  const params = new URLSearchParams();
  if (propertyId) params.set('propertyId', propertyId);
  if (leadId) params.set('leadId', leadId);
  const docs = (await serverApiGet<DocRow[]>(`/api/documents?${params.toString()}`)) ?? [];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-slate-900">Documentos</h2>
        {canManage && <DocumentUpload propertyId={propertyId} leadId={leadId} compact />}
      </div>

      {docs.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">Nenhum documento vinculado.</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {docs.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">{doc.title}</p>
                <p className="text-xs text-slate-400">
                  {DOCUMENT_CATEGORY_LABEL[doc.category as keyof typeof DOCUMENT_CATEGORY_LABEL] ??
                    doc.category}{' '}
                  · {fileSize(doc.sizeBytes)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <a
                  href={`${API}/api/documents/${doc.id}/download`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-brand hover:underline"
                >
                  Baixar
                </a>
                {canManage && <DocumentDeleteButton documentId={doc.id} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
