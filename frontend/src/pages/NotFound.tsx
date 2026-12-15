import { ButtonLink } from '../components/Button';
import { EmptyState } from '../components/EmptyState';

export function NotFound() {
  return (
    <EmptyState
      title="Página não encontrada"
      description="O endereço que você acessou não existe ou foi movido."
      action={<ButtonLink to="/">Voltar para o início</ButtonLink>}
    />
  );
}
