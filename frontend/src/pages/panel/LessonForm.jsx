import { useState } from 'react';
import { AlertCircle, FileVideo, Link2, Paperclip, Upload } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../../api/client';
import { Field, Modal } from '../../components/ui';

const MAX_VIDEO = 500 * 1024 * 1024;
const MAX_ATTACHMENT = 50 * 1024 * 1024;

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/**
 * Criar/editar aula. O vídeo pode ser um ficheiro (fica privado na plataforma)
 * ou um link (YouTube, Vimeo ou .mp4).
 */
export default function LessonForm({ courseId, lesson, onClose, onSaved }) {
  const editing = Boolean(lesson);
  const [form, setForm] = useState({
    title: lesson?.title || '',
    description: lesson?.description || '',
    video_url: lesson?.video_url || '',
    is_preview: Boolean(lesson?.is_preview),
  });
  const [mode, setMode] = useState(lesson?.has_video_file || !lesson?.video_url ? 'file' : 'url');
  const [video, setVideo] = useState(null);
  const [attachment, setAttachment] = useState(null);
  const [removeVideo, setRemoveVideo] = useState(false);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(null);

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!form.title.trim()) local.title = 'Indique o título da aula.';
    if (video && video.size > MAX_VIDEO) local.video = 'O vídeo tem mais de 500 MB.';
    if (attachment && attachment.size > MAX_ATTACHMENT) local.attachment = 'O material tem mais de 50 MB.';
    setErrors(local);
    if (Object.keys(local).length) return;

    const data = new FormData();
    if (!editing) data.append('course_id', courseId);
    data.append('title', form.title.trim());
    data.append('description', form.description);
    data.append('is_preview', form.is_preview ? '1' : '0');

    if (mode === 'url') {
      data.append('video_url', form.video_url.trim());
      if (editing && lesson.has_video_file) data.append('remove_video', '1');
    } else {
      if (video) data.append('video', video);
      if (editing && removeVideo && !video) data.append('remove_video', '1');
      if (editing && (video || !lesson.video_url)) data.append('video_url', '');
    }
    if (attachment) data.append('attachment', attachment);
    if (editing && removeAttachment && !attachment) data.append('remove_attachment', '1');
    if (editing) data.append('_method', 'PUT');

    setError('');
    setProgress(0);
    try {
      await api.post(editing ? `/lessons/${lesson.id}` : '/lessons', data, {
        onUploadProgress: (ev) => ev.total && setProgress(Math.round((ev.loaded * 100) / ev.total)),
      });
      onSaved();
    } catch (err) {
      if (err.response?.status === 422) setErrors(fieldErrors(err));
      else if (err.response?.status === 413) setError('O ficheiro é demasiado grande para o servidor.');
      else setError(errorMessage(err));
      setProgress(null);
    }
  };

  const busy = progress !== null;

  return (
    <Modal variant="light" title={editing ? 'Editar aula' : 'Nova aula'} onClose={busy ? () => {} : onClose}>
      <form className="form-grid modal__body" onSubmit={submit} noValidate>
        {error && (
          <div className="alert alert--danger" role="alert">
            <AlertCircle /> {error}
          </div>
        )}
        <Field label="Título *" id="lesson-title" error={errors.title}>
          <input id="lesson-title" name="title" className="input" value={form.title} onChange={onChange} maxLength={255} />
        </Field>
        <Field label="Descrição" id="lesson-description" error={errors.description} hint="O que o aluno vai aprender nesta aula.">
          <textarea id="lesson-description" name="description" className="input" rows={4} value={form.description} onChange={onChange} />
        </Field>

        <div className="field">
          <span className="field__label">Vídeo</span>
          <div className="chips" role="group" aria-label="Origem do vídeo">
            <button type="button" className="chip" aria-pressed={mode === 'file'} onClick={() => setMode('file')}>
              <Upload size={14} /> Carregar ficheiro
            </button>
            <button type="button" className="chip" aria-pressed={mode === 'url'} onClick={() => setMode('url')}>
              <Link2 size={14} /> Link
            </button>
          </div>
        </div>

        {mode === 'file' ? (
          <Field id="lesson-video" error={errors.video} hint="MP4, WebM ou MOV, até 500 MB. Fica privado: só os alunos inscritos o veem.">
            {editing && lesson.has_video_file && !video && (
              <label className="check-inline">
                <FileVideo size={16} /> Já tem um vídeo carregado.
                <input type="checkbox" checked={removeVideo} onChange={(e) => setRemoveVideo(e.target.checked)} /> Remover
              </label>
            )}
            <label className={`dropzone ${video ? 'dropzone--filled' : ''}`}>
              <FileVideo aria-hidden="true" />
              <span>{video ? `${video.name} (${mb(video.size)})` : editing && lesson.has_video_file ? 'Substituir vídeo' : 'Escolher vídeo'}</span>
              <input id="lesson-video" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => setVideo(e.target.files[0] || null)} />
            </label>
          </Field>
        ) : (
          <Field id="lesson-url" error={errors.video_url} hint="YouTube, Vimeo ou link direto para um ficheiro .mp4.">
            <input
              id="lesson-url"
              name="video_url"
              type="url"
              className="input"
              placeholder="https://www.youtube.com/watch?v=…"
              value={form.video_url}
              onChange={onChange}
            />
          </Field>
        )}

        <Field label="Material de apoio" id="lesson-attachment" error={errors.attachment} hint="PDF, imagens, Office ou ZIP, até 50 MB.">
          {editing && lesson.has_attachment && !attachment && (
            <label className="check-inline">
              <Paperclip size={16} /> Já tem material.
              <input type="checkbox" checked={removeAttachment} onChange={(e) => setRemoveAttachment(e.target.checked)} /> Remover
            </label>
          )}
          <label className={`dropzone dropzone--sm ${attachment ? 'dropzone--filled' : ''}`}>
            <Paperclip aria-hidden="true" />
            <span>{attachment ? `${attachment.name} (${mb(attachment.size)})` : 'Escolher ficheiro'}</span>
            <input id="lesson-attachment" type="file" onChange={(e) => setAttachment(e.target.files[0] || null)} />
          </label>
        </Field>

        <label className="check-inline check-inline--long">
          <input type="checkbox" name="is_preview" checked={form.is_preview} onChange={onChange} />
          Aula de amostra (qualquer visitante pode ver antes de comprar)
        </label>

        {busy && (
          <div className="stack">
            <div className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${progress}%` }} />
            </div>
            <span className="muted small">{progress < 100 ? `A enviar… ${progress}%` : 'A processar…'}</span>
          </div>
        )}

        <div className="modal__actions">
          <button type="button" className="btn btn--outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'A guardar…' : editing ? 'Guardar aula' : 'Adicionar aula'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
