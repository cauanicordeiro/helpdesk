interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

const sizeClasses = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-[3px]',
  lg: 'h-12 w-12 border-4',
};

export function Spinner({ size = 'md', label = 'Carregando' }: SpinnerProps) {
  return (
    <span role="status" aria-label={label} className="inline-flex items-center justify-center">
      <span
        aria-hidden="true"
        className={`block rounded-full border-borda border-t-amarelo motion-safe:animate-spin ${sizeClasses[size]}`}
      />
    </span>
  );
}

export function PageSpinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16" role="status" aria-label={label}>
      <Spinner size="lg" label={label} />
      <p className="text-creme/80">{label}</p>
    </div>
  );
}
