export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`font-display font-semibold tracking-tight ${className}`}>
      <span className="text-slate-900">Imob</span>
      <span className="text-gradient-brand">IA</span>
    </span>
  );
}
