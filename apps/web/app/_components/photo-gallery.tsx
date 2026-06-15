'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

/**
 * Galeria de fotos do imóvel: upload (multipart), listagem (via endpoint
 * assinado da API) e exclusão. O servidor é a fonte da verdade — após cada
 * ação chamamos router.refresh() para recarregar a lista.
 */
export function PhotoGallery({
  propertyId,
  photos,
}: {
  propertyId: string;
  photos: { id: string }[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    try {
      // Uploads em paralelo (um request por arquivo).
      await Promise.all(
        Array.from(files).map(async (file) => {
          const fd = new FormData();
          fd.append('file', file);
          const res = await fetch(`${API}/api/properties/${propertyId}/photos`, {
            method: 'POST',
            credentials: 'include',
            body: fd,
          });
          if (!res.ok) {
            const data = (await res.json().catch(() => ({}))) as { message?: string };
            throw new Error(data.message ?? 'Falha no upload');
          }
        }),
      );
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha no upload');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function remove(photoId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${API}/api/properties/${propertyId}/photos/${photoId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok && res.status !== 204) throw new Error('Falha ao excluir');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao excluir');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Fotos {photos.length > 0 && <span className="text-slate-400">({photos.length})</span>}
        </h2>
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-brand-foreground disabled:opacity-60"
        >
          {busy ? 'Enviando…' : '+ Adicionar fotos'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={(e) => uploadFiles(e.target.files)}
        />
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
          {error}
        </p>
      )}

      {photos.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-400">
          Nenhuma foto ainda. Adicione fotos do imóvel (JPEG, PNG ou WebP, até 10 MB).
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`${API}/api/properties/${propertyId}/photos/${photo.id}?variant=thumb`}
                alt="Foto do imóvel"
                loading="lazy"
                className="h-full w-full bg-slate-100 object-cover"
              />
              <button
                type="button"
                onClick={() => remove(photo.id)}
                disabled={busy}
                aria-label="Excluir foto"
                className="absolute right-1 top-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white opacity-0 transition group-hover:opacity-100"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
