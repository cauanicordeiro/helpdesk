import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Logo } from '../components/Logo';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage } from '../lib/api';

const DEMO_CREDENTIALS = [
  { label: 'Administrador', email: 'admin@helpdesk.dev', password: 'admin123' },
  { label: 'Técnico 1 · Seg–Sex 08h–12h', email: 'tecnico1@helpdesk.dev', password: 'tecnico123' },
  { label: 'Técnico 2 · Seg–Sex 13h–18h', email: 'tecnico2@helpdesk.dev', password: 'tecnico123' },
  { label: 'Técnico 3 · Seg–Sáb 09h–17h', email: 'tecnico3@helpdesk.dev', password: 'tecnico123' },
  { label: 'Cliente demo', email: 'cliente@helpdesk.dev', password: 'cliente123' },
];

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) nextErrors.email = 'Informe seu e-mail.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Informe um e-mail válido.';
    if (!password) nextErrors.password = 'Informe sua senha.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setFormError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/');
    } catch (error) {
      setFormError(getErrorMessage(error, 'Não foi possível entrar. Confira e-mail e senha.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6 text-center">
        <Logo size="lg" />
        <p className="mt-2 text-creme/80">HelpDesk ✦ suporte técnico sem enrolação</p>
      </div>

      <Card>
        <h1 className="text-2xl font-extrabold text-creme">Entrar</h1>
        <p className="mt-1 text-creme/75">Acesse para abrir e acompanhar chamados.</p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
          {formError && <Alert type="error" message={formError} />}
          <Input
            id="login-email"
            label="E-mail"
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          <Input
            id="login-password"
            label="Senha"
            type="password"
            autoComplete="current-password"
            placeholder="Sua senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          <Button type="submit" loading={submitting} className="w-full">
            Entrar
          </Button>
        </form>

        <p className="mt-5 text-center text-creme/80">
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className="font-extrabold text-verde-suave underline underline-offset-2 hover:text-amarelo">
            Criar conta de cliente
          </Link>
        </p>
      </Card>

      <Card className="mt-4">
        <h2 className="text-lg font-extrabold text-creme">Contas demo para testar</h2>
        <p className="mt-1 text-sm text-creme/70">Toque em uma conta para preencher o formulário.</p>
        <ul className="mt-3 flex flex-col gap-2">
          {DEMO_CREDENTIALS.map((demo) => (
            <li key={demo.email}>
              <button
                type="button"
                onClick={() => {
                  setEmail(demo.email);
                  setPassword(demo.password);
                  setErrors({});
                  setFormError(null);
                }}
                className="flex min-h-[44px] w-full flex-col items-start rounded-xl border border-borda bg-fundo px-4 py-2 text-left transition hover:border-verde-suave"
              >
                <span className="font-bold text-creme">{demo.label}</span>
                <span className="text-sm text-creme/70">
                  {demo.email} · {demo.password}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
