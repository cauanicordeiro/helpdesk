import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ROLE_LABELS } from '../lib/types';
import { Avatar } from './Avatar';
import { Logo } from './Logo';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const navItems: NavItem[] = [
    { to: '/', label: 'Início', end: true },
    { to: '/chamados', label: 'Chamados' },
  ];
  if (user.role === 'customer') navItems.push({ to: '/chamados/novo', label: 'Novo chamado' });
  if (user.role === 'admin') navItems.push({ to: '/servicos', label: 'Serviços' });
  navItems.push({ to: '/tecnicos', label: 'Técnicos' });
  navItems.push({ to: '/perfil', label: 'Perfil' });

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-amarelo focus:px-4 focus:py-2 focus:font-bold focus:text-fundo"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-40 border-b border-borda bg-fundo/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <Link to="/" aria-label="HelpDesk caucode_ — ir para o início" className="flex items-center gap-2">
            <Logo />
            <span className="hidden rounded-full bg-superficie px-2.5 py-0.5 text-sm font-bold text-verde-suave sm:inline">
              HelpDesk
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-3">
            <Link to="/perfil" className="flex min-h-[44px] items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-superficie">
              <Avatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
              <span className="hidden flex-col leading-tight sm:flex">
                <span className="font-bold text-creme">{user.name}</span>
                <span className="text-sm text-creme/70">{ROLE_LABELS[user.role]}</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[44px] rounded-full border border-borda px-4 py-2 font-bold text-creme transition hover:border-amarelo hover:text-amarelo"
            >
              Sair
            </button>
          </div>

          <nav aria-label="Navegação principal" className="w-full overflow-x-auto">
            <ul className="flex gap-1 pb-1">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center whitespace-nowrap rounded-full px-4 py-2 font-bold transition ${
                        isActive
                          ? 'bg-amarelo text-fundo'
                          : 'text-creme/85 hover:bg-superficie hover:text-verde-suave'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="border-t border-borda py-4">
        <p className="text-center text-sm text-creme/60">
          HelpDesk · <span className="font-bold text-creme/80">caucode<span className="text-amarelo">_</span></span> ✦ códigos, energético e vida real
        </p>
      </footer>
    </div>
  );
}
