interface AlertProps {
  type: 'success' | 'error' | 'info';
  message: string;
}

const styles = {
  success: 'border-verde-suave bg-verde-suave/15 text-creme',
  error: 'border-[#E07A5F] bg-[#E07A5F]/15 text-creme',
  info: 'border-amarelo bg-amarelo/10 text-creme',
};

const labels = {
  success: 'Sucesso',
  error: 'Erro',
  info: 'Aviso',
};

const symbols = {
  success: '✓',
  error: '⚠',
  info: '✦',
};

/** Feedback com ícone + rótulo textual: a cor nunca é o único sinal. */
export function Alert({ type, message }: AlertProps) {
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2 rounded-xl border px-4 py-3 ${styles[type]}`}
    >
      <span aria-hidden="true" className="mt-0.5 font-extrabold">
        {symbols[type]}
      </span>
      <p>
        <strong>{labels[type]}:</strong> {message}
      </p>
    </div>
  );
}
