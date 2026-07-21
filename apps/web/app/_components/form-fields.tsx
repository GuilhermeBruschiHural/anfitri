'use client';

import { type ChangeEvent, type ReactNode, useState } from 'react';

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-2 focus:ring-brand/20';

export function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="font-display text-lg font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function Field({
  label,
  required,
  hint,
  full,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={full ? 'sm:col-span-2' : undefined}>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-brand">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: 'text' | 'email' | 'url' | 'number';
}) {
  return (
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
      className={inputClass}
    />
  );
}

export function MoneyInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
        R$
      </span>
      <input
        inputMode="decimal"
        value={value}
        placeholder="0,00"
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} pl-9`}
      />
    </div>
  );
}

export function SelectInput({
  value,
  onChange,
  options,
  placeholder = 'Selecione…',
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand/30"
      />
      {label}
    </label>
  );
}

export function CheckboxGroup({
  options,
  selected,
  onToggle,
  allowCustom = true,
}: {
  options: readonly string[];
  selected: string[];
  onToggle: (option: string) => void;
  /** Permite adicionar opções extras não previstas na lista (default: true). */
  allowCustom?: boolean;
}) {
  const [custom, setCustom] = useState('');
  // Valores selecionados que não estão na lista padrão = adicionados manualmente.
  const extras = selected.filter((s) => !options.includes(s));

  function addCustom() {
    const value = custom.trim();
    if (value && !selected.some((s) => s.toLowerCase() === value.toLowerCase())) {
      onToggle(value);
    }
    setCustom('');
  }

  return (
    <div className="sm:col-span-2">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {options.map((option) => (
          <Toggle
            key={option}
            label={option}
            checked={selected.includes(option)}
            onChange={() => onToggle(option)}
          />
        ))}
        {extras.map((option) => (
          <div key={option} className="flex items-center gap-1.5 text-sm text-brand">
            <input
              type="checkbox"
              checked
              onChange={() => onToggle(option)}
              className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand/30"
            />
            <span className="truncate">{option}</span>
          </div>
        ))}
      </div>
      {allowCustom && (
        <div className="mt-3 flex gap-2">
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder="Adicionar outro…"
            className={`${inputClass} max-w-xs`}
          />
          <button
            type="button"
            onClick={addCustom}
            className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:border-brand/40 hover:text-brand"
          >
            + Adicionar
          </button>
        </div>
      )}
    </div>
  );
}
