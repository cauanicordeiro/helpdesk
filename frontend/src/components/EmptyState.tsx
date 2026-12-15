import type { ReactNode } from 'react';
import { Card } from './Card';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center gap-3 py-10 text-center">
      <span aria-hidden="true" className="text-3xl text-verde-suave">
        ✦
      </span>
      <h2 className="text-xl font-extrabold text-creme">{title}</h2>
      {description && <p className="max-w-md text-creme/80">{description}</p>}
      {action}
    </Card>
  );
}
