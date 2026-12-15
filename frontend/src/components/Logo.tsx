interface LogoProps {
  size?: 'sm' | 'lg';
}

export function Logo({ size = 'sm' }: LogoProps) {
  return (
    <span className={`font-black tracking-tight text-creme ${size === 'lg' ? 'text-4xl' : 'text-2xl'}`}>
      caucode<span className="text-amarelo">_</span>
    </span>
  );
}
