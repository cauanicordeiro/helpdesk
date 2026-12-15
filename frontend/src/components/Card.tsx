import type { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
}

export function Card({ padded = true, className = '', children, ...props }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-borda bg-superficie shadow-suave ${padded ? 'p-4 sm:p-6' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
