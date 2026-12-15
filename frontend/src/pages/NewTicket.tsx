import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Button, ButtonLink } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Input, Textarea } from '../components/Input';
import { PageSpinner } from '../components/Spinner';
import { createTicket, fetchServices, getErrorMessage } from '../lib/api';
import { formatCurrency, parseDecimal } from '../lib/format';
import type { Service } from '../lib/types';

interface FormErrors {
  title?: string;
  description?: string;
  services?: string;
}

export function NewTicket() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [services, setServices] = useState<Service[]>([]);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchServices()
      .then((data) => {
        if (!cancelled) setServices(data);
      })
      .catch((err) => {
        if (!cancelled) setServicesError(getErrorMessage(err, 'Não foi possível carregar os serviços.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingServices(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedServices = useMemo(
    () => services.filter((service) => selectedIds.some((id) => String(id) === String(service.id))),
    [services, selectedIds],
  );
  const total = useMemo(
    () => selectedServices.reduce((sum, service) => sum + parseDecimal(service.price), 0),
    [selectedServices],
  );

  function toggleService(service: Service) {
    setSelectedIds((current) => {
      const exists = current.some((id) => String(id) === String(service.id));
      return exists ? current.filter((id) => String(id) !== String(service.id)) : [...current, service.id];
    });
    setErrors((current) => ({ ...current, services: undefined }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (title.trim().length < 3) nextErrors.title = 'Informe um título com pelo menos 3 caracteres.';
    if (description.trim().length < 10) nextErrors.description = 'Descreva o problema com pelo menos 10 caracteres.';
    if (selectedIds.length === 0) nextErrors.services = 'Selecione pelo menos um serviço.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setFormError(null);
    setSubmitting(true);
    try {
      const ticket = await createTicket({
        title: title.trim(),
        description: description.trim(),
        serviceIds: selectedIds,
      });
      navigate(`/chamados/${ticket.id}`);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Não foi possível abrir o chamado. Tente novamente.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link to="/chamados" className="inline-flex min-h-[44px] items-center font-bold text-verde-suave underline underline-offset-2 hover:text-amarelo">
          ← Voltar para chamados
        </Link>
        <h1 className="text-3xl font-black text-creme">Novo chamado</h1>
        <p className="mt-1 text-creme/75">Conte o que está acontecendo e escolha os serviços que você precisa.</p>
      </div>

      {loadingServices ? (
        <PageSpinner label="Carregando serviços…" />
      ) : servicesError ? (
        <Alert type="error" message={servicesError} />
      ) : services.length === 0 ? (
        <EmptyState title="Nenhum serviço disponível" description="Ainda não há serviços cadastrados para abrir um chamado." />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
          <Card className="flex flex-col gap-5">
            {formError && <Alert type="error" message={formError} />}
            <Input
              id="ticket-title"
              label="Título"
              placeholder="Ex.: Computador não liga"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={errors.title}
            />
            <Textarea
              id="ticket-description"
              label="Descrição"
              placeholder="Descreva o problema com o máximo de detalhes: o que acontece, desde quando, o que você já tentou…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              error={errors.description}
            />

            <fieldset aria-describedby={errors.services ? 'services-error' : undefined}>
              <legend className="font-bold text-creme">Serviços</legend>
              <p className="mt-1 text-sm text-creme/70">Selecione pelo menos um serviço.</p>
              <ul className="mt-3 flex flex-col gap-2">
                {services.map((service) => {
                  const checked = selectedIds.some((id) => String(id) === String(service.id));
                  const inputId = `service-${service.id}`;
                  return (
                    <li key={String(service.id)}>
                      <label
                        htmlFor={inputId}
                        className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${
                          checked ? 'border-amarelo bg-amarelo/10' : 'border-borda bg-fundo hover:border-verde-suave/60'
                        }`}
                      >
                        <input
                          id={inputId}
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleService(service)}
                          className="h-5 w-5 shrink-0 accent-[#FFC93C]"
                        />
                        <span className="min-w-0 flex-1 font-bold text-creme">{service.name}</span>
                        <span className="font-extrabold text-amarelo">{formatCurrency(service.price)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {errors.services && (
                <p id="services-error" role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-bold text-[#FFB4A2]">
                  <span aria-hidden="true">⚠</span>
                  {errors.services}
                </p>
              )}
            </fieldset>
          </Card>

          <Card className="lg:sticky lg:top-32" aria-label="Resumo do chamado">
            <h2 className="text-xl font-extrabold text-creme">Resumo</h2>
            {selectedServices.length === 0 ? (
              <p className="mt-3 text-creme/70">Nenhum serviço selecionado ainda.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {selectedServices.map((service) => (
                  <li key={String(service.id)} className="flex items-start justify-between gap-3">
                    <span className="text-creme/85">{service.name}</span>
                    <span className="font-bold text-creme">{formatCurrency(service.price)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex items-center justify-between border-t border-borda pt-4" aria-live="polite">
              <span className="font-bold text-creme">Total</span>
              <span className="text-2xl font-black text-amarelo">{formatCurrency(total)}</span>
            </div>
            <p className="mt-1 text-sm text-creme/60">O total final é confirmado pelo servidor ao abrir o chamado.</p>
            <Button type="submit" loading={submitting} className="mt-4 w-full">
              Abrir chamado
            </Button>
            <ButtonLink to="/chamados" variant="ghost" className="mt-2 w-full">
              Cancelar
            </ButtonLink>
          </Card>
        </form>
      )}
    </div>
  );
}
