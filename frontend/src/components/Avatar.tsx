import { resolveAvatarUrl } from '../lib/api';
import { getInitials } from '../lib/format';

interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-24 w-24 text-2xl',
};

export function Avatar({ name, avatarUrl, size = 'md' }: AvatarProps) {
  const src = resolveAvatarUrl(avatarUrl);
  if (src) {
    return (
      <img
        src={src}
        alt={`Foto de ${name}`}
        className={`shrink-0 rounded-full border-2 border-borda object-cover ${sizeClasses[size]}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-borda bg-verde-suave font-extrabold text-fundo ${sizeClasses[size]}`}
    >
      {getInitials(name)}
    </span>
  );
}
