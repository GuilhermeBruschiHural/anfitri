'use client';

import { useEffect, useState } from 'react';
import { AuroraBackground } from './backgrounds/aurora-background';
import { HudBackground } from './backgrounds/hud-background';
import { NeuralBackground } from './backgrounds/neural-background';

type Variant = 'hud' | 'neural' | 'aurora';

const STORAGE_KEY = 'imobia.bg';
const OPTIONS: { id: Variant; label: string }[] = [
  { id: 'hud', label: 'HUD' },
  { id: 'neural', label: 'Neural' },
  { id: 'aurora', label: 'Aurora' },
];

function isVariant(value: string | null): value is Variant {
  return value === 'hud' || value === 'neural' || value === 'aurora';
}

/**
 * Renderiza um dos fundos e oferece um seletor flutuante para comparar ao vivo.
 * Temporário: ao escolher a versão final, fixamos o vencedor e removemos o seletor.
 */
export function BackgroundSwitcher() {
  // Padrão: Neural (escolha preferida do humano em 2026-06-09). Seletor mantido
  // para validação; quando confirmado, fixar e remover o seletor.
  const [variant, setVariant] = useState<Variant>('neural');

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isVariant(saved)) setVariant(saved);
  }, []);

  function choose(next: Variant) {
    setVariant(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }

  return (
    <>
      {variant === 'hud' && <HudBackground />}
      {variant === 'neural' && <NeuralBackground />}
      {variant === 'aurora' && <AuroraBackground />}

      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-1 rounded-full border border-slate-200 bg-white/85 p-1 text-xs shadow-lg backdrop-blur">
        <span className="px-2 text-slate-400">Fundo</span>
        {OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => choose(option.id)}
            className={`rounded-full px-3 py-1 font-medium transition ${
              variant === option.id
                ? 'bg-brand text-brand-foreground'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </>
  );
}
