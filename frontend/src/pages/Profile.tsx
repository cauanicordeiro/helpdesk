import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Alert } from '../components/Alert';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage, uploadAvatar } from '../lib/api';
import { formatDate } from '../lib/format';
import { ROLE_LABELS } from '../lib/types';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function Profile() {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!user) return null;

  function clearSelection() {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setFeedback(null);
    if (!file) {
      clearSelection();
      return;
    }
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setFileError('Formato não aceito. Envie uma imagem JPG, PNG ou WebP.');
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setFileError('A imagem é muito grande. O tamanho máximo é 2 MB.');
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }
    setFileError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleUpload() {
    if (!selectedFile) return;
    setUploading(true);
    setFeedback(null);
    try {
      const updatedUser = await uploadAvatar(selectedFile);
      updateUser(updatedUser);
      clearSelection();
      setFeedback({ type: 'success', message: 'Foto de perfil atualizada.' });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err, 'Não foi possível enviar a foto.') });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-black text-creme">Meu perfil</h1>
        <p className="mt-1 text-creme/75">Seus dados e foto de perfil.</p>
      </div>

      {feedback && <Alert type={feedback.type} message={feedback.message} />}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="text-xl font-extrabold text-creme">Dados da conta</h2>
          <div className="mt-4 flex items-center gap-4">
            <Avatar name={user.name} avatarUrl={user.avatarUrl} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-2xl font-black text-creme">{user.name}</p>
              <p className="truncate text-creme/75">{user.email}</p>
              <span className="mt-2 inline-block rounded-full bg-verde-suave px-3 py-1 text-sm font-extrabold text-fundo">
                {ROLE_LABELS[user.role]}
              </span>
            </div>
          </div>
          <dl className="mt-5 flex flex-col gap-3 border-t border-borda pt-4">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="font-bold text-creme/70">Nome</dt>
              <dd className="text-creme">{user.name}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="font-bold text-creme/70">E-mail</dt>
              <dd className="text-creme">{user.email}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="font-bold text-creme/70">Perfil</dt>
              <dd className="text-creme">{ROLE_LABELS[user.role]}</dd>
            </div>
            {user.role === 'technician' && (
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="font-bold text-creme/70">Horário de atendimento</dt>
                <dd className="text-creme">{user.availability ?? 'Não informado'}</dd>
              </div>
            )}
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="font-bold text-creme/70">Conta criada em</dt>
              <dd className="text-creme">{formatDate(user.createdAt)}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-xl font-extrabold text-creme">Foto de perfil</h2>
          <div className="mt-4 flex flex-col items-start gap-4">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Prévia da nova foto de perfil"
                className="h-24 w-24 rounded-full border-2 border-amarelo object-cover"
              />
            ) : (
              <Avatar name={user.name} avatarUrl={user.avatarUrl} size="lg" />
            )}
            <p className="text-sm text-creme/70">
              {previewUrl ? 'Esta é a prévia da nova foto. Confirme para enviar.' : 'Esta é sua foto atual.'} Formatos aceitos: JPG, PNG ou WebP, até 2 MB.
            </p>

            <div className="flex w-full flex-col gap-1.5">
              <label htmlFor="avatar-file" className="font-bold text-creme">
                Escolher nova foto
              </label>
              <input
                ref={fileInputRef}
                id="avatar-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                aria-invalid={Boolean(fileError)}
                aria-describedby={fileError ? 'avatar-error' : undefined}
                className="min-h-[44px] w-full rounded-xl border border-borda bg-fundo px-4 py-2 text-creme file:mr-3 file:min-h-[36px] file:rounded-full file:border-0 file:bg-amarelo file:px-4 file:font-bold file:text-fundo"
              />
              {fileError && (
                <p id="avatar-error" role="alert" className="flex items-start gap-1.5 text-sm font-bold text-[#FFB4A2]">
                  <span aria-hidden="true">⚠</span>
                  {fileError}
                </p>
              )}
            </div>

            {selectedFile && (
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void handleUpload()} loading={uploading}>
                  Enviar foto
                </Button>
                <Button variant="secondary" disabled={uploading} onClick={clearSelection}>
                  Cancelar
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
