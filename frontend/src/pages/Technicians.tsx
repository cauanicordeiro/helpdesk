import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Alert } from '../components/Alert';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Input } from '../components/Input';
import { PageSpinner } from '../components/Spinner';
import { useAuth } from '../contexts/AuthContext';
import { createTechnician, fetchTechnicians, getErrorMessage, updateTechnician } from '../lib/api';
import type { User } from '../lib/types';

interface CreateErrors {
  name?: string;
  email?: string;
  password?: string;
  availability?: string;
}

export function Technicians() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [technicians, setTechnicians] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createAvailability, setCreateAvailability] = useState('');
  const [createErrors, setCreateErrors] = useState<CreateErrors>({});
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAvailability, setEditAvailability] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTechnicians(await fetchTechnicians());
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar os técnicos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    const nextErrors: CreateErrors = {};
    if (createName.trim().length < 2) nextErrors.name = 'Informe o nome do técnico.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createEmail.trim())) nextErrors.email = 'Informe um e-mail válido.';
    if (createPassword.length < 6) nextErrors.password = 'A senha precisa ter pelo menos 6 caracteres.';
    if (!createAvailability.trim()) nextErrors.availability = 'Informe o horário de atendimento.';
    setCreateErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setCreating(true);
    setFeedback(null);
    try {
      const technician = await createTechnician({
        name: createName.trim(),
        email: createEmail.trim(),
        password: createPassword,
        availability: createAvailability.trim(),
      });
      setTechnicians((current) => [...current, technician]);
      setFeedback({ type: 'success', message: `Técnico ${technician.name} criado.` });
      setCreateName('');
      setCreateEmail('');
      setCreatePassword('');
      setCreateAvailability('');
      setShowCreate(false);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'Não foi possível criar o técnico.') });
    } finally {
      setCreating(false);
    }
  }

  function startEdit(technician: User) {
    setEditingId(String(technician.id));
    setEditName(technician.name);
    setEditAvailability(technician.availability ?? '');
    setEditError(null);
  }

  async function handleEdit(technician: User) {
    if (editName.trim().length < 2) {
      setEditError('Informe o nome do técnico.');
      return;
    }
    if (!editAvailability.trim()) {
      setEditError('Informe o horário de atendimento.');
      return;
    }
    setSavingEdit(true);
    setFeedback(null);
    try {
      const updated = await updateTechnician(technician.id, {
        name: editName.trim(),
        availability: editAvailability.trim(),
      });
      setTechnicians((current) => current.map((t) => (String(t.id) === String(updated.id) ? updated : t)));
      setFeedback({ type: 'success', message: `Técnico ${updated.name} atualizado.` });
      setEditingId(null);
    } catch (err) {
      setEditError(getErrorMessage(err, 'Não foi possível salvar as alterações.'));
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black text-creme">Técnicos</h1>
          <p className="mt-1 text-creme/75">Equipe de suporte e horários de atendimento.</p>
        </div>
        {isAdmin && !showCreate && <Button onClick={() => setShowCreate(true)}>Novo técnico</Button>}
      </div>

      {feedback && <Alert type={feedback.type} message={feedback.message} />}

      {isAdmin && showCreate && (
        <Card>
          <h2 className="text-xl font-extrabold text-creme">Cadastrar técnico</h2>
          <form onSubmit={handleCreate} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              id="tech-name"
              label="Nome"
              placeholder="Nome do técnico"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              error={createErrors.name}
            />
            <Input
              id="tech-email"
              label="E-mail"
              type="email"
              placeholder="tecnico@helpdesk.dev"
              value={createEmail}
              onChange={(e) => setCreateEmail(e.target.value)}
              error={createErrors.email}
            />
            <Input
              id="tech-password"
              label="Senha inicial"
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={createPassword}
              onChange={(e) => setCreatePassword(e.target.value)}
              error={createErrors.password}
            />
            <Input
              id="tech-availability"
              label="Horário de atendimento"
              placeholder="Ex.: Seg–Sex 08h–12h"
              value={createAvailability}
              onChange={(e) => setCreateAvailability(e.target.value)}
              error={createErrors.availability}
            />
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" loading={creating}>
                Criar técnico
              </Button>
              <Button variant="secondary" disabled={creating} onClick={() => setShowCreate(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <PageSpinner label="Carregando técnicos…" />
      ) : error ? (
        <div className="flex flex-col gap-3">
          <Alert type="error" message={error} />
          <div>
            <Button variant="secondary" onClick={() => void load()}>
              Tentar novamente
            </Button>
          </div>
        </div>
      ) : technicians.length === 0 ? (
        <EmptyState
          title="Nenhum técnico cadastrado"
          description={isAdmin ? 'Cadastre o primeiro técnico para começar a atender chamados.' : 'A equipe de suporte ainda não foi cadastrada.'}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Lista de técnicos">
          {technicians.map((technician) => (
            <li key={String(technician.id)}>
              <Card className="flex h-full flex-col gap-3">
                {editingId === String(technician.id) ? (
                  <div className="flex flex-col gap-3">
                    <h3 className="text-lg font-extrabold text-creme">Editar técnico</h3>
                    {editError && <Alert type="error" message={editError} />}
                    <Input
                      id={`edit-name-${technician.id}`}
                      label="Nome"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                    <Input
                      id={`edit-availability-${technician.id}`}
                      label="Horário de atendimento"
                      placeholder="Ex.: Seg–Sex 08h–12h"
                      value={editAvailability}
                      onChange={(e) => setEditAvailability(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button loading={savingEdit} onClick={() => void handleEdit(technician)}>
                        Salvar
                      </Button>
                      <Button variant="secondary" disabled={savingEdit} onClick={() => setEditingId(null)}>
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <Avatar name={technician.name} avatarUrl={technician.avatarUrl} />
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-extrabold text-creme">{technician.name}</h3>
                        <p className="truncate text-sm text-creme/70">{technician.email}</p>
                      </div>
                    </div>
                    <p className="flex items-center gap-2 text-creme/85">
                      <span aria-hidden="true" className="text-verde-suave">◷</span>
                      {technician.availability ?? 'Horário não informado'}
                    </p>
                    {isAdmin && (
                      <div className="mt-auto">
                        <Button variant="secondary" onClick={() => startEdit(technician)}>
                          Editar nome/horário
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
