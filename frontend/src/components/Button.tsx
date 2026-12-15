import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Spinner } from './Spinner';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-amarelo text-fundo font-extrabold shadow-brilho hover:brightness-105 active:brightness-95 disabled:bg-borda disabled:text-creme/60 disabled:shadow-none',
  secondary:
    'bg-superficie text-creme border border-borda font-bold hover:border-verde-suave hover:text-verde-suave disabled:opacity-50',
  ghost: 'bg-transparent text-verde-suave font-bold hover:bg-superficie disabled:opacity-50',
  danger:
    'bg-[#8C3B2E] text-creme font-bold hover:bg-[#A04735] disabled:opacity-50',
};

export function Button({ variant = 'primary', loading = false, disabled, children, className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2 text-base transition motion-safe:hover:-translate-y-px disabled:cursor-not-allowed disabled:translate-y-0 ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {loading && <Spinner size="sm" label="Processando" />}
      {children}
    </button>
  );
}

interface ButtonLinkProps {
  to: string;
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
}

/** Link com aparência de botão (evita aninhar <button> dentro de <a>). */
export function ButtonLink({ to, variant = 'primary', className = '', children }: ButtonLinkProps) {
  return (
    <Link
      to={to}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2 text-base transition motion-safe:hover:-translate-y-px ${variantClasses[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}
