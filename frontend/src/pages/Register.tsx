import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Logo } from '../components/Logo';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage } from '../lib/api';

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (name.trim().length < 2) nextErrors.name = 'Informe seu nome (mínimo 2 caracteres).';
    if (!email.trim()) nextErrors.email = 'Informe seu e-mail.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Informe um e-mail válido.';
    if (password.length < 6) nextErrors.password = 'A senha precisa ter pelo menos 6 caracteres.';
    if (confirmPassword !== password) nextErrors.confirmPassword = 'As senhas não conferem.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setFormError(null);
    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/');
    } catch (error) {
      setFormError(getErrorMessage(error, 'Não foi possível criar sua conta. Tente novamente.'));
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
        <h1 className="text-2xl font-extrabold text-creme">Criar conta</h1>
        <p className="mt-1 text-creme/75">Cadastro de cliente para abrir chamados de suporte.</p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
          {formError && <Alert type="error" message={formError} />}
          <Input
            id="register-name"
            label="Nome"
            autoComplete="name"
            placeholder="Seu nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
          />
          <Input
            id="register-email"
            label="E-mail"
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          <Input
            id="register-password"
            label="Senha"
            type="password"
            autoComplete="new-password"
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          <Input
            id="register-confirm-password"
            label="Confirmar senha"
            type="password"
            autoComplete="new-password"
            placeholder="Repita a senha"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={errors.confirmPassword}
          />
          <Button type="submit" loading={submitting} className="w-full">
            Criar conta
          </Button>
        </form>

        <p className="mt-5 text-center text-creme/80">
          Já tem conta?{' '}
          <Link to="/login" className="font-extrabold text-verde-suave underline underline-offset-2 hover:text-amarelo">
            Entrar
          </Link>
        </p>
      </Card>
    </main>
  );
}
