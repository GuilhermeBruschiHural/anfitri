import type { Metadata } from 'next';
import Link from 'next/link';
import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_LABEL } from '@imobia/shared';
import { DocumentDeleteButton } from '../../_components/document-delete-button';
import { DocumentUpload } from '../../_components/document-upload';
import { serverApiGet } from '../../lib/api-server';

export const metadata: Metadata = { title: 'Documentos — ImobIA' };

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type DocRow = {
  id: string;
  category: string;
  title: string;
  description: string | null;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByName: string | null;
  createdAt: string;
};

type SearchParams = Record<string, string | string[] | undefined>;

const selectClass =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand';

function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function DocumentosPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');
  const q = get('q');
  const category = get('category');

  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  const qs = params.toString();
  const hasFilters = qs.length > 0;

  const [docs, me] = await Promise.all([
    serverApiGet<DocRow[]>(`/api/documents${hasFilters ? `?${qs}` : ''}`),
    serverApiGet<{ user: { role: string } }>('/api/me'),
  ]);
  const list = docs ?? [];
  const role = me?.user.role ?? 'BROKER';
  const canManage = role === 'OWNER' || role === 'ADMIN';

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Documentos</h1>
          <p className="mt-1 text-sm text-slate-500">
            Acervo central da imobiliária.{' '}
            {canManage ? 'Você pode enviar e excluir.' : 'Acesso somente leitura.'}
          </p>
        </div>
        {canManage && <DocumentUpload />}
      </div>

      <form method="get" className="mt-6 flex flex-wrap items-center gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por título, arquivo ou descrição…"
          className="min-w-[240px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <select name="category" defaultValue={category} className={selectClass}>
          <option value="">Categoria: todas</option>
          {DOCUMENT_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-foreground"
        >
          Filtrar
        </button>
        {hasFilters && (
          <Link href="/app/documentos" className="text-sm text-slate-500 hover:text-brand">
            Limpar
          </Link>
        )}
      </form>

      {list.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-600">
            {hasFilters ? 'Nenhum documento encontrado.' : 'Nenhum documento no acervo ainda.'}
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Documento</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Tamanho</th>
                <th className="px-4 py-3">Enviado por</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{doc.title}</p>
                    <p className="text-xs text-slate-400">{doc.fileName}</p>
                    {doc.description && (
                      <p className="mt-0.5 text-xs text-slate-500">{doc.description}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
                      {DOCUMENT_CATEGORY_LABEL[doc.category as keyof typeof DOCUMENT_CATEGORY_LABEL] ??
                        doc.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{fileSize(doc.sizeBytes)}</td>
                  <td className="px-4 py-3 text-slate-600">{doc.uploadedByName ?? '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
