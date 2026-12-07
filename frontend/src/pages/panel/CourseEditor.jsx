import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  FileVideo,
  ImagePlus,
  Link2,
  Megaphone,
  Paperclip,
  Pencil,
  Plus,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { CourseCover } from '../../components/CourseCard';
import { EmptyState, Field, PageLoading } from '../../components/ui';
import { CourseStatus, panelBase } from '../../components/PanelLayout';
import { formatDate, formatKz, isFree } from '../../utils/format';
import LessonForm from './LessonForm';

const TABS = [
  { key: 'details', label: 'Detalhes' },
  { key: 'lessons', label: 'Aulas' },
  { key: 'students', label: 'Alunos' },
  { key: 'announcements', label: 'Avisos' },
];

/* ----------------------------------------------------------------------------- */
/* Detalhes                                                                       */
/* ----------------------------------------------------------------------------- */

function DetailsForm({ course, onSaved }) {
  const { user } = useAuth();
  const admin = user.role === 'admin';
  const [form, setForm] = useState({
    title: course?.title || '',
    description: course?.description || '',
    price: course ? String(Number(course.price || 0)) : '0',
    instructor_id: course?.instructor_id ? String(course.instructor_id) : admin ? '' : String(user.id),
  });
  const [thumb, setThumb] = useState(null);
  const [preview, setPreview] = useState(course?.thumbnail_url || null);
  const [instructors, setInstructors] = useState([]);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!admin) return;
    Promise.all([
      api.get('/admin/users', { params: { role: 'instructor' } }),
      api.get('/admin/users', { params: { role: 'admin' } }),
    ])
      .then(([a, b]) => setInstructors([...a.data.data, ...b.data.data]))
      .catch(() => {});
  }, [admin]);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const pickThumb = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrors((x) => ({ ...x, thumbnail: 'A imagem tem mais de 2 MB.' }));
      return;
    }
    setErrors((x) => ({ ...x, thumbnail: undefined }));
    setThumb(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!form.title.trim()) local.title = 'Indique o título.';
    if (!form.description.trim()) local.description = 'Escreva uma descrição.';
    if (admin && !form.instructor_id) local.instructor_id = 'Escolha o instrutor.';
    setErrors(local);
    if (Object.keys(local).length) return;

    const data = new FormData();
    data.append('title', form.title.trim());
    data.append('description', form.description.trim());
    if (admin) {
      data.append('price', form.price || '0');
      data.append('instructor_id', form.instructor_id);
    }
    if (thumb) data.append('thumbnail', thumb);
    if (course) data.append('_method', 'PUT');

    setBusy(true);
    setMsg(null);
    try {
      const { data: res } = await api.post(course ? `/courses/${course.id}` : '/courses', data);
      setThumb(null);
      setMsg({ tone: 'success', text: course ? 'Alterações guardadas.' : 'Curso criado.' });
      onSaved(res.course || res);
    } catch (err) {
      if (err.response?.status === 422) setErrors(fieldErrors(err));
      else setMsg({ tone: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="editor-details" onSubmit={submit} noValidate>
      <div className="form-grid">
        {msg && (
          <div className={`alert alert--${msg.tone}`} role="status">
            {msg.tone === 'success' ? <CheckCircle2 /> : <AlertCircle />} {msg.text}
          </div>
        )}
        <Field label="Título *" id="title" error={errors.title}>
          <input id="title" name="title" className="input" value={form.title} onChange={onChange} maxLength={255} />
        </Field>
        <Field label="Descrição *" id="description" error={errors.description} hint="Para quem é o curso, o que vai aprender e o que precisa. Linhas em branco separam parágrafos.">
          <textarea id="description" name="description" className="input" rows={8} value={form.description} onChange={onChange} />
        </Field>
        {admin ? (
          <div className="form-grid form-grid--2">
            <Field label="Preço (Kz)" id="price" error={errors.price} hint="0 = curso gratuito.">
              <input id="price" name="price" type="number" min="0" step="100" className="input" value={form.price} onChange={onChange} />
            </Field>
            <Field label="Instrutor *" id="instructor_id" error={errors.instructor_id}>
              <select id="instructor_id" name="instructor_id" className="input" value={form.instructor_id} onChange={onChange}>
                <option value="">Escolher…</option>
                {instructors.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} {u.role === 'admin' ? '(admin)' : ''}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        ) : (
          course && (
            <p className="muted small">
              Preço: <strong>{isFree(course) ? 'Gratuito' : formatKz(course.price)}</strong> (definido pela administração)
            </p>
          )
        )}
        <div>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'A guardar…' : course ? 'Guardar alterações' : 'Criar curso'}
          </button>
        </div>
      </div>

      <div className="field">
        <span className="field__label">Imagem de capa</span>
        <label className="thumb-picker">
          {preview ? <img src={preview} alt="" /> : <CourseCover title={form.title} />}
          <span className="thumb-picker__overlay">
            <ImagePlus size={20} /> {preview ? 'Trocar imagem' : 'Escolher imagem'}
          </span>
          <input type="file" accept="image/*" onChange={pickThumb} />
        </label>
        <span className={errors.thumbnail ? 'error' : 'hint'}>{errors.thumbnail || 'JPG ou PNG, até 2 MB, de preferência 1600×1000.'}</span>
      </div>
    </form>
  );
}

/* ----------------------------------------------------------------------------- */
/* Aulas                                                                          */
/* ----------------------------------------------------------------------------- */

function Lessons({ course, onChanged }) {
  const [lessons, setLessons] = useState(null);
  const [editing, setEditing] = useState(undefined); // undefined = fechado, null = nova
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api
      .get('/lessons', { params: { course_id: course.id } })
      .then(({ data }) => setLessons(data))
      .catch((err) => setError(errorMessage(err)));
  }, [course.id]);

  useEffect(() => {
    load();
  }, [load]);

  const move = async (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= lessons.length) return;
    const list = [...lessons];
    [list[index], list[target]] = [list[target], list[index]];
    setLessons(list);
    setBusy(true);
    try {
      // renumera só as aulas cuja posição mudou
      await Promise.all(
        list.map((l, i) => (l.order !== i + 1 ? api.put(`/lessons/${l.id}`, { order: i + 1 }) : null)).filter(Boolean)
      );
      load();
    } catch (err) {
      setError(errorMessage(err));
      load();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (l) => {
    if (!window.confirm(`Apagar a aula «${l.title}»? O vídeo e o material são apagados.`)) return;
    try {
      await api.delete(`/lessons/${l.id}`);
      load();
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="stack-lg">
      <div className="panel-subhead">
        <p className="muted">Organize as aulas pela ordem em que os alunos as devem ver.</p>
        <button type="button" className="btn btn--accent btn--sm" onClick={() => setEditing(null)}>
          <Plus size={16} /> Nova aula
        </button>
      </div>

      {error && <div className="alert alert--danger">{error}</div>}
      {!lessons && !error && <PageLoading />}
      {lessons && lessons.length === 0 && (
        <EmptyState
          icon={FileVideo}
          title="Ainda sem aulas"
          text="Adicione a primeira aula: um vídeo (ficheiro ou link), uma descrição e, se quiser, material de apoio."
          action={
            <button type="button" className="btn" onClick={() => setEditing(null)}>
              Adicionar aula
            </button>
          }
        />
      )}

      {lessons && lessons.length > 0 && (
        <ol className="list-card lesson-admin">
          {lessons.map((l, i) => (
            <li key={l.id} className="lesson-admin__row">
              <span className="lesson-row__num">{i + 1}</span>
              <div className="lesson-admin__main">
                <strong>{l.title}</strong>
                <span className="lesson-admin__tags">
                  {l.has_video_file && (
                    <span className="badge badge--success">
                      <FileVideo /> Vídeo carregado
                    </span>
                  )}
                  {!l.has_video_file && l.video_url && (
                    <span className="badge badge--accent">
                      <Link2 /> Vídeo por link
                    </span>
                  )}
                  {!l.has_video_file && !l.video_url && <span className="badge badge--warning">Sem vídeo</span>}
                  {l.has_attachment && (
                    <span className="badge badge--accent">
                      <Paperclip /> Material
                    </span>
                  )}
                  {l.is_preview && <span className="badge badge--dark">Amostra</span>}
                </span>
              </div>
              <div className="lesson-admin__actions">
                <button type="button" className="icon-btn icon-btn--plain" onClick={() => move(i, -1)} disabled={busy || i === 0} aria-label="Subir">
                  <ArrowUp size={16} />
                </button>
                <button type="button" className="icon-btn icon-btn--plain" onClick={() => move(i, 1)} disabled={busy || i === lessons.length - 1} aria-label="Descer">
                  <ArrowDown size={16} />
                </button>
                <button type="button" className="icon-btn icon-btn--plain" onClick={() => setEditing(l)} aria-label={`Editar ${l.title}`}>
                  <Pencil size={16} />
                </button>
                <button type="button" className="icon-btn" onClick={() => remove(l)} aria-label={`Apagar ${l.title}`}>
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {editing !== undefined && (
        <LessonForm
          courseId={course.id}
          lesson={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            load();
            onChanged();
          }}
        />
      )}
    </div>
  );
}

/* ----------------------------------------------------------------------------- */
/* Alunos                                                                         */
/* ----------------------------------------------------------------------------- */

const ENROLL_LABEL = { active: 'Ativo', completed: 'Concluiu', revoked: 'Acesso retirado' };

function Students({ course }) {
  const { user } = useAuth();
  const admin = user.role === 'admin';
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .get('/enrollments', { params: { course_id: course.id } })
      .then(({ data }) => setItems(data))
      .catch((err) => setError(errorMessage(err)));
  }, [course.id]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (e, status) => {
    const verb = status === 'revoked' ? 'Retirar o acesso de' : 'Devolver o acesso a';
    if (!window.confirm(`${verb} ${e.student?.name}?`)) return;
    try {
      await api.put(`/enrollments/${e.id}/status`, { status });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (error) return <div className="alert alert--danger">{error}</div>;
  if (!items) return <PageLoading />;
  if (items.length === 0) return <EmptyState icon={Users} title="Ainda sem alunos" text="Os alunos inscritos aparecem aqui com o progresso." />;

  return (
    <div className="table-wrap">
      <table className="table table--stack">
        <thead>
          <tr>
            <th>Aluno</th>
            <th>Inscrição</th>
            <th>Progresso</th>
            <th>Estado</th>
            {admin && <th aria-label="Ações" />}
          </tr>
        </thead>
        <tbody>
          {items.map((e) => (
            <tr key={e.id}>
              <td>
                <strong>{e.student?.name}</strong>
                <span className="muted small block">{e.student?.email}</span>
              </td>
              <td className="nowrap" data-label="Inscrição">{formatDate(e.created_at)}</td>
              <td data-label="Progresso">
                <div className="progress-cell">
                  <div className="progress">
                    <span style={{ width: `${e.progress_percent}%` }} />
                  </div>
                  <span className="small">{e.progress_percent}%</span>
                </div>
              </td>
              <td data-label="Estado">
                <span className={`status status--${e.status === 'revoked' ? 'danger' : e.status === 'completed' ? 'success' : 'info'}`}>
                  {ENROLL_LABEL[e.status]}
                </span>
              </td>
              {admin && (
                <td className="nowrap table__actions">
                  {e.status === 'revoked' ? (
                    <button type="button" className="link-btn" onClick={() => setStatus(e, 'active')}>
                      Devolver acesso
                    </button>
                  ) : (
                    <button type="button" className="link-btn link-btn--danger" onClick={() => setStatus(e, 'revoked')}>
                      Retirar acesso
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ----------------------------------------------------------------------------- */
/* Avisos                                                                         */
/* ----------------------------------------------------------------------------- */

function CourseAnnouncements({ course }) {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState({ title: '', body: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api
      .get(`/courses/${course.id}/announcements`)
      .then(({ data }) => setItems(data))
      .catch((err) => setError(errorMessage(err)));
  }, [course.id]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return;
    setBusy(true);
    setError('');
    try {
      await api.post(`/courses/${course.id}/announcements`, { title: form.title.trim(), body: form.body.trim() });
      setForm({ title: '', body: '' });
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (a) => {
    if (!window.confirm('Apagar este aviso?')) return;
    await api.delete(`/announcements/${a.id}`).catch((err) => setError(errorMessage(err)));
    load();
  };

  return (
    <div className="stack-lg">
      <form className="panel form-grid" onSubmit={submit}>
        <h2 className="h3">Novo aviso para a turma</h2>
        <p className="muted small">Todos os alunos inscritos recebem uma notificação.</p>
        <Field label="Título" id="ann-title">
          <input id="ann-title" className="input" value={form.title} maxLength={255} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
        </Field>
        <Field label="Mensagem" id="ann-body">
          <textarea id="ann-body" className="input" rows={4} value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} />
        </Field>
        <div>
          <button type="submit" className="btn" disabled={busy || !form.title.trim() || !form.body.trim()}>
            <Send size={16} /> {busy ? 'A publicar…' : 'Publicar aviso'}
          </button>
        </div>
      </form>

      {error && <div className="alert alert--danger">{error}</div>}
      {items && items.length === 0 && <EmptyState icon={Megaphone} title="Sem avisos publicados" />}
      {items && items.length > 0 && (
        <ul className="announcements">
          {items.map((a) => (
            <li key={a.id}>
              <div className="qa-item__head">
                <span className="muted small">
                  {a.user?.name} · {formatDate(a.created_at)}
                </span>
                <button type="button" className="icon-btn" onClick={() => remove(a)} aria-label="Apagar aviso">
                  <Trash2 size={16} />
                </button>
              </div>
              <h3 className="h3">{a.title}</h3>
              <p className="prose">{a.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------------------- */
/* Página                                                                         */
/* ----------------------------------------------------------------------------- */

function StatusActions({ course, onChanged }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const admin = user.role === 'admin';
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [price, setPrice] = useState(String(Number(course.price || 0)));

  const run = async (fn, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setMsg(null);
    try {
      const { data } = await fn();
      setMsg({ tone: 'success', text: data.message });
      onChanged();
    } catch (err) {
      setMsg({ tone: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const destroy = async () => {
    if (!window.confirm(`Apagar definitivamente o curso «${course.title}»? Não é possível desfazer.`)) return;
    setBusy(true);
    try {
      await api.delete(`/courses/${course.id}`);
      navigate('/admin/courses', { replace: true });
    } catch (err) {
      setMsg({ tone: 'danger', text: errorMessage(err) });
      setBusy(false);
    }
  };

  return (
    <div className="status-box">
      <div className="status-box__row">
        <CourseStatus status={course.status} />
        <span className="muted small">
          {course.status === 'draft' && (admin ? 'Só visível no painel.' : 'Quando estiver pronto, envie para revisão. A administração define o preço e publica.')}
          {course.status === 'in_review' && (admin ? 'O instrutor pediu a publicação.' : 'A aguardar revisão da administração.')}
          {course.status === 'published' && `Publicado${course.published_at ? ` em ${formatDate(course.published_at)}` : ''} · ${isFree(course) ? 'Gratuito' : formatKz(course.price)}`}
        </span>
      </div>

      {msg && <div className={`alert alert--${msg.tone}`}>{msg.text}</div>}

      <div className="toolbar">
        {!admin && course.status === 'draft' && (
          <button type="button" className="btn btn--accent btn--sm" disabled={busy} onClick={() => run(() => api.post(`/courses/${course.id}/submit`))}>
            <Send size={16} /> Enviar para revisão
          </button>
        )}
        {admin && course.status !== 'published' && (
          <div className="publish-inline">
            <label htmlFor="publish-price" className="sr-only">
              Preço
            </label>
            <input id="publish-price" type="number" min="0" step="100" className="input" value={price} onChange={(e) => setPrice(e.target.value)} />
            <span className="muted small">Kz</span>
            <button
              type="button"
              className="btn btn--accent btn--sm"
              disabled={busy}
              onClick={() => run(() => api.post(`/courses/${course.id}/publish`, { price: Number(price || 0) }), `Publicar «${course.title}» por ${Number(price) > 0 ? formatKz(price) : 'grátis'}?`)}
            >
              <CheckCircle2 size={16} /> Publicar
            </button>
          </div>
        )}
        {admin && course.status !== 'draft' && (
          <button
            type="button"
            className="btn btn--outline btn--sm"
            disabled={busy}
            onClick={() =>
              run(
                () => api.post(`/courses/${course.id}/unpublish`),
                course.status === 'published'
                  ? 'Retirar o curso da loja? Quem já comprou continua com acesso.'
                  : 'Devolver o curso ao instrutor (rascunho)?'
              )
            }
          >
            {course.status === 'published' ? 'Retirar da loja' : 'Devolver ao instrutor'}
          </button>
        )}
        {course.status === 'published' && (
          <Link to={`/courses/${course.slug}`} className="btn btn--outline btn--sm" target="_blank" rel="noopener noreferrer">
            Ver na loja <ExternalLink size={14} />
          </Link>
        )}
        <Link to={`/learn/${course.slug}`} className="btn btn--outline btn--sm">
          Pré-visualizar aulas
        </Link>
        {admin && (
          <button type="button" className="link-btn link-btn--danger" onClick={destroy} disabled={busy}>
            <Trash2 size={16} /> Apagar curso
          </button>
        )}
      </div>
    </div>
  );
}

export default function CourseEditor() {
  const { id, tab: tabParam } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const base = panelBase(user);
  const isNew = id === 'new';
  const tab = TABS.some((t) => t.key === tabParam) ? tabParam : 'details';

  const [course, setCourse] = useState(null);
  const [state, setState] = useState(isNew ? 'ok' : 'loading');

  const load = useCallback(() => {
    if (isNew) return;
    api
      .get(`/courses/${id}`)
      .then(({ data }) => {
        setCourse(data);
        setState('ok');
      })
      .catch((err) => setState([403, 404].includes(err.response?.status) ? 'missing' : 'error'));
  }, [id, isNew]);

  useEffect(() => {
    load();
  }, [load]);

  if (state === 'loading') return <PageLoading />;
  if (state !== 'ok') {
    return (
      <EmptyState
        icon={AlertCircle}
        title={state === 'missing' ? 'Curso não encontrado' : 'Não foi possível carregar o curso'}
        action={
          <Link to={user.role === 'admin' ? '/admin/courses' : '/instructor'} className="btn btn--outline">
            Voltar aos cursos
          </Link>
        }
      />
    );
  }

  const listPath = user.role === 'admin' ? '/admin/courses' : '/instructor';

  if (isNew) {
    return (
      <div className="stack-lg">
        <nav className="breadcrumb breadcrumb--light" aria-label="Caminho">
          <Link to={listPath}>Cursos</Link> <span aria-hidden="true">/</span> <span aria-current="page">Novo curso</span>
        </nav>
        <h1 className="h2">Novo curso</h1>
        <p className="muted">Comece pelo essencial. Depois de criar, pode adicionar as aulas.</p>
        <DetailsForm course={null} onSaved={(c) => navigate(`${base}/courses/${c.id}/lessons`, { replace: true })} />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="stack">
        <nav className="breadcrumb breadcrumb--light" aria-label="Caminho">
          <Link to={listPath}>Cursos</Link> <span aria-hidden="true">/</span> <span aria-current="page">{course.title}</span>
        </nav>
        <h1 className="h2">{course.title}</h1>
        {user.role === 'admin' && course.instructor && <span className="muted">Instrutor: {course.instructor.name}</span>}
      </div>

      <StatusActions course={course} onChanged={load} />

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <Link
            key={t.key}
            to={`${base}/courses/${course.id}${t.key === 'details' ? '' : `/${t.key}`}`}
            role="tab"
            aria-selected={tab === t.key}
            className="tab"
            replace
          >
            {t.label}
            {t.key === 'lessons' && <span className="tab__count">{course.lessons_count}</span>}
          </Link>
        ))}
      </div>

      <div className="tab-panel" key={tab}>
        {tab === 'details' && <DetailsForm course={course} onSaved={load} />}
        {tab === 'lessons' && <Lessons course={course} onChanged={load} />}
        {tab === 'students' && <Students course={course} />}
        {tab === 'announcements' && <CourseAnnouncements course={course} />}
      </div>
    </div>
  );
}
