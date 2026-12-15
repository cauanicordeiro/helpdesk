import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Input } from '../components/Input';
import { PageSpinner } from '../components/Spinner';
import { createService, deleteService, fetchServices, getErrorMessage, updateService } from '../lib/api';
import { formatCurrency, formatDate } from '../lib/format';
import type { Service } from '../lib/types';

interface FormErrors {
  name?: string;
  price?: string;
}

export function Services() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [editing, setEditing] = useState<Service | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setServices(await fetchServices());
    } catch (err) {
      setError(getErrorMessage(err, 'Não foi possível carregar os serviços.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startCreate() {
    setEditing(null);
    setName('');
    setPrice('');
    setFormErrors({});
  }

  function startEdit(service: Service) {
    setEditing(service);
    setName(service.name);
    setPrice(service.price);
    setFormErrors({});
    document.getElementById('service-name')?.focus();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsedPrice = Number.parseFloat(price.replace(',', '.'));
    const nextErrors: FormErrors = {};
    if (name.trim().length < 2) nextErrors.name = 'Informe o nome do serviço (mínimo 2 caracteres).';
    if (!price || Number.isNaN(parsedPrice) || parsedPrice <= 0) nextErrors.price = 'Informe um preço maior que zero.';
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      if (editing) {
        const updated = await updateService(editing.id, name.trim(), parsedPrice);
        setServices((current) => current.map((s) => (String(s.id) === String(updated.id) ? updated : s)));
        setFeedback({ type: 'success', message: `Serviço "${updated.name}" atualizado.` });
      } else {
        const created = await createService(name.trim(), parsedPrice);
        setServices((current) => [...current, created]);
        setFeedback({ type: 'success', message: `Serviço "${created.name}" criado.` });
      }
      startCreate();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'Não foi possível salvar o serviço.') });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(service: Service) {
    setDeleteLoading(true);
    setFeedback(null);
    try {
      await deleteService(service.id);
      setServices((current) => current.filter((s) => String(s.id) !== String(service.id)));
      if (editing && String(editing.id) === String(service.id)) startCreate();
      setFeedback({ type: 'success', message: `Serviço "${service.name}" excluído.` });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'Não foi possível excluir o serviço.') });
    } finally {
      setDeleteLoading(false);
      setDeletingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-black text-creme">Serviços</h1>
        <p className="mt-1 text-creme/75">Catálogo de serviços oferecidos no suporte (administração).</p>
      </div>

      {feedback && <Alert type={feedback.type} message={feedback.message} />}

      <Card>
        <h2 className="text-xl font-extrabold text-creme">{editing ? `Editar serviço` : 'Novo serviço'}</h2>
        <form onSubmit={handleSubmit} noValidate className="mt-4 grid gap-4 sm:grid-cols-[1fr_200px_auto] sm:items-end">
          <Input
            id="service-name"
            label="Nome do serviço"
            placeholder="Ex.: Formatação e instalação"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={formErrors.name}
          />
          <Input
            id="service-price"
            label="Preço (R$)"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="150.00"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            error={formErrors.price}
          />
          <div className="flex gap-2">
            <Button type="submit" loading={submitting}>
              {editing ? 'Salvar' : 'Criar serviço'}
            </Button>
            {editing && (
              <Button variant="secondary" onClick={startCreate} disabled={submitting}>
                Cancelar
              </Button>
            )}
          </div>
        </form>
      </Card>

      {loading ? (
        <PageSpinner label="Carregando serviços…" />
      ) : error ? (
        <div className="flex flex-col gap-3">
          <Alert type="error" message={error} />
          <div>
            <Button variant="secondary" onClick={() => void load()}>
              Tentar novamente
            </Button>
          </div>
        </div>
      ) : services.length === 0 ? (
        <EmptyState title="Nenhum serviço cadastrado" description="Crie o primeiro serviço usando o formulário acima." />
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Lista de serviços">
          {services.map((service) => (
            <li key={String(service.id)}>
              <Card className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-extrabold text-creme">{service.name}</h3>
                  <p className="text-sm text-creme/65">Cadastrado em {formatDate(service.createdAt)}</p>
                </div>
                <p className="text-xl font-black text-amarelo">{formatCurrency(service.price)}</p>
                {deletingId === String(service.id) ? (
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Confirmar exclusão de ${service.name}`}>
                    <span className="font-bold text-creme">Excluir este serviço?</span>
                    <Button variant="danger" loading={deleteLoading} onClick={() => void handleDelete(service)}>
                      Sim, excluir
                    </Button>
                    <Button variant="secondary" disabled={deleteLoading} onClick={() => setDeletingId(null)}>
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => startEdit(service)}>
                      Editar
                    </Button>
                    <Button variant="danger" onClick={() => setDeletingId(String(service.id))}>
                      Excluir
                    </Button>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
