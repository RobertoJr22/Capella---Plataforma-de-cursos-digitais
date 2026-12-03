import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  ExternalLink,
  Megaphone,
  MessageCircleQuestion,
  PlayCircle,
  Send,
  Trash2,
} from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, PageLoading } from '../../components/ui';
import VideoPlayer, { videoSource } from '../../components/VideoPlayer';
import { formatDate, timeAgo } from '../../utils/format';

const ACCESS = ['active', 'completed'];
const STAFF = ['instructor', 'admin'];

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function Author({ user, when }) {
  const staff = STAFF.includes(user?.role);
  return (
    <div className="qa-author">
      <span className={`avatar avatar--sm ${staff ? 'avatar--staff' : ''}`}>{initials(user?.name)}</span>
      <strong>{user?.name}</strong>
      {staff && <span className="badge badge--accent">{user.role === 'admin' ? 'Equipa' : 'Professor'}</span>}
      <span className="muted small">· {timeAgo(when)}</span>
    </div>
  );
}

/* ----------------------------------------------------------------------------- */
/* Dúvidas da aula                                                                */
/* ----------------------------------------------------------------------------- */

function ReplyForm({ questionId, onSent }) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(`/questions/${questionId}/answers`, { body: body.trim() });
      setBody('');
      onSent(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="qa-reply" onSubmit={send}>
      <label className="sr-only" htmlFor={`reply-${questionId}`}>
        Responder
      </label>
      <input
        id={`reply-${questionId}`}
        className="input"
        placeholder="Escreva uma resposta…"
        value={body}
        maxLength={5000}
        onChange={(e) => setBody(e.target.value)}
      />
      <button type="submit" className="btn btn--sm" disabled={busy || !body.trim()} aria-label="Enviar resposta">
        <Send size={16} />
      </button>
      {error && <span className="error">{error}</span>}
    </form>
  );
}

function Questions({ lesson, highlight, canManage }) {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [openReplies, setOpenReplies] = useState({});

  useEffect(() => {
    setItems(null);
    api
      .get(`/lessons/${lesson.id}/questions`)
      .then(({ data }) => setItems(data))
      .catch((err) => setError(errorMessage(err)));
  }, [lesson.id]);

  // abrir a dúvida indicada na notificação
  useEffect(() => {
    if (!highlight || !items) return;
    setOpenReplies((o) => ({ ...o, [highlight]: true }));
    const el = document.getElementById(`question-${highlight}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlight, items]);

  const ask = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(`/lessons/${lesson.id}/questions`, { body: body.trim() });
      setItems((list) => [data, ...(list || [])]);
      setBody('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (q) => {
    if (!window.confirm('Apagar esta dúvida e as respostas?')) return;
    try {
      await api.delete(`/questions/${q.id}`);
      setItems((list) => list.filter((x) => x.id !== q.id));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const removeAnswer = async (q, a) => {
    if (!window.confirm('Apagar esta resposta?')) return;
    try {
      await api.delete(`/answers/${a.id}`);
      setItems((list) => list.map((x) => (x.id === q.id ? { ...x, answers: x.answers.filter((y) => y.id !== a.id) } : x)));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="qa">
      <form className="qa-ask" onSubmit={ask}>
        <label htmlFor="ask" className="h3">
          Tem alguma dúvida sobre esta aula?
        </label>
        <textarea
          id="ask"
          className="input"
          rows={3}
          placeholder="Descreva a sua dúvida. O professor é notificado e os colegas também podem ajudar."
          value={body}
          maxLength={5000}
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="qa-ask__actions">
          <button type="submit" className="btn btn--sm" disabled={busy || !body.trim()}>
            {busy ? 'A publicar…' : 'Publicar dúvida'}
          </button>
        </div>
      </form>

      {error && <div className="alert alert--danger">{error}</div>}
      {!items && !error && <PageLoading />}
      {items && items.length === 0 && (
        <EmptyState icon={MessageCircleQuestion} title="Ainda sem dúvidas nesta aula" text="Seja o primeiro a perguntar." />
      )}

      <ul className="qa-list">
        {items?.map((q) => {
          const canDelete = q.user_id === user.id || canManage;
          const repliesOpen = openReplies[q.id] || q.answers.length <= 2;
          return (
            <li key={q.id} id={`question-${q.id}`} className={`qa-item ${String(highlight) === String(q.id) ? 'qa-item--highlight' : ''}`}>
              <div className="qa-item__head">
                <Author user={q.user} when={q.created_at} />
                {canDelete && (
                  <button type="button" className="icon-btn" onClick={() => remove(q)} aria-label="Apagar dúvida">
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              <p className="qa-item__body">{q.body}</p>

              {q.answers.length > 0 && (
                <ul className="qa-answers">
                  {(repliesOpen ? q.answers : q.answers.slice(0, 1)).map((a) => (
                    <li key={a.id} className={STAFF.includes(a.user?.role) ? 'qa-answer--staff' : ''}>
                      <div className="qa-item__head">
                        <Author user={a.user} when={a.created_at} />
                        {(a.user_id === user.id || canManage) && (
                          <button type="button" className="icon-btn" onClick={() => removeAnswer(q, a)} aria-label="Apagar resposta">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                      <p className="qa-item__body">{a.body}</p>
                    </li>
                  ))}
                  {!repliesOpen && (
                    <li>
                      <button type="button" className="link-btn" onClick={() => setOpenReplies((o) => ({ ...o, [q.id]: true }))}>
                        Ver mais {q.answers.length - 1} respostas
                      </button>
                    </li>
                  )}
                </ul>
              )}

              <ReplyForm
                questionId={q.id}
                onSent={(answer) =>
                  setItems((list) => list.map((x) => (x.id === q.id ? { ...x, answers: [...x.answers, answer] } : x)))
                }
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ----------------------------------------------------------------------------- */
/* Avisos do curso                                                                */
/* ----------------------------------------------------------------------------- */

function Announcements({ courseId }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/courses/${courseId}/announcements`)
      .then(({ data }) => setItems(data))
      .catch((err) => setError(errorMessage(err)));
  }, [courseId]);

  if (error) return <div className="alert alert--danger">{error}</div>;
  if (!items) return <PageLoading />;
  if (items.length === 0) {
    return <EmptyState icon={Megaphone} title="Sem avisos" text="Os avisos do professor para a turma aparecem aqui." />;
  }

  return (
    <ul className="announcements">
      {items.map((a) => (
        <li key={a.id}>
          <span className="muted small">
            {a.user?.name} · {formatDate(a.created_at)}
          </span>
          <h3 className="h3">{a.title}</h3>
          <p className="prose">{a.body}</p>
        </li>
      ))}
    </ul>
  );
}

/* ----------------------------------------------------------------------------- */
/* Página                                                                         */
/* ----------------------------------------------------------------------------- */

const TABS = [
  { key: 'overview', label: 'Visão geral' },
  { key: 'questions', label: 'Dúvidas' },
  { key: 'announcements', label: 'Avisos' },
];

export default function Learn() {
  const { slug, lessonId } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [completed, setCompleted] = useState(new Set());
  const [lesson, setLesson] = useState(null);
  const [state, setState] = useState('loading');
  const [lessonError, setLessonError] = useState('');
  const [toggling, setToggling] = useState(false);
  const [autoNext, setAutoNext] = useState(false);
  const tabsRef = useRef(null);

  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : params.get('question') ? 'questions' : 'overview';
  const highlight = params.get('question');

  const canManage = course && user && (user.role === 'admin' || user.id === course.instructor_id);
  const hasAccess = course && (canManage || ACCESS.includes(course.enrollment?.status));
  const isStudent = course?.enrollment && ACCESS.includes(course.enrollment.status);

  // 1. curso + aulas + progresso
  useEffect(() => {
    let alive = true;
    setState('loading');
    (async () => {
      try {
        const { data: c } = await api.get(`/courses/${slug}`);
        if (!alive) return;
        setCourse(c);
        const manage = user.role === 'admin' || user.id === c.instructor_id;
        if (!manage && !ACCESS.includes(c.enrollment?.status)) {
          setState('ok');
          return;
        }
        const [{ data: ls }, progress] = await Promise.all([
          api.get('/lessons', { params: { course_id: c.id } }),
          api.get(`/courses/${c.id}/progress`).catch(() => ({ data: { completed_lesson_ids: [] } })),
        ]);
        if (!alive) return;
        setLessons(ls);
        setCompleted(new Set(progress.data.completed_lesson_ids));
        setState('ok');
      } catch (err) {
        if (alive) setState(err.response?.status === 404 ? 'missing' : 'error');
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug, user]);

  const currentIndex = useMemo(() => lessons.findIndex((l) => String(l.id) === String(lessonId)), [lessons, lessonId]);

  // 2. sem aula escolhida → primeira por concluir
  useEffect(() => {
    if (state !== 'ok' || !lessons.length || lessonId) return;
    const next = lessons.find((l) => !completed.has(l.id)) || lessons[0];
    navigate(`/learn/${slug}/lessons/${next.id}${window.location.search}`, { replace: true });
  }, [state, lessons, lessonId, completed, navigate, slug]);

  // 3. aula atual (com URLs assinados do vídeo e do material)
  useEffect(() => {
    if (!lessonId || state !== 'ok') return;
    let alive = true;
    setLesson(null);
    setLessonError('');
    api
      .get(`/lessons/${lessonId}`)
      .then(({ data }) => alive && setLesson(data))
      .catch((err) => alive && setLessonError(errorMessage(err, 'Não foi possível abrir esta aula.')));
    return () => {
      alive = false;
    };
  }, [lessonId, state]);

  useEffect(() => {
    if (course && lesson) document.title = `${lesson.title} · ${course.title}`;
    return () => {
      document.title = 'Capella Studio';
    };
  }, [course, lesson]);

  const prev = currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;
  const goTo = useCallback((l) => navigate(`/learn/${slug}/lessons/${l.id}`), [navigate, slug]);

  const setDone = useCallback(
    async (id, done) => {
      if (!isStudent) return;
      setToggling(true);
      try {
        if (done) await api.post(`/lessons/${id}/complete`);
        else await api.delete(`/lessons/${id}/complete`);
        setCompleted((s) => {
          const n = new Set(s);
          if (done) n.add(id);
          else n.delete(id);
          return n;
        });
      } catch {
        /* mantém o estado anterior */
      } finally {
        setToggling(false);
      }
    },
    [isStudent]
  );

  const onEnded = useCallback(() => {
    if (!lesson) return;
    if (!completed.has(lesson.id)) setDone(lesson.id, true);
    if (next) setAutoNext(true);
  }, [lesson, completed, setDone, next]);

  useEffect(() => setAutoNext(false), [lessonId]);

  const selectTab = (key) => {
    const p = new URLSearchParams(params);
    if (key === 'overview') p.delete('tab');
    else p.set('tab', key);
    if (key !== 'questions') p.delete('question');
    setParams(p, { replace: true });
  };

  if (state === 'loading') return <PageLoading />;
  if (state === 'missing') return <Navigate to="/courses" replace />;
  if (state === 'error') {
    return (
      <div className="container section">
        <EmptyState icon={AlertCircle} title="Não foi possível abrir o curso" text="Verifique a ligação e tente novamente." />
      </div>
    );
  }
  if (!hasAccess) return <Navigate to={`/courses/${slug}`} replace />;

  const total = lessons.length;
  const doneCount = lessons.filter((l) => completed.has(l.id)).length;
  const percent = total ? Math.round((doneCount * 100) / total) : 0;
  const source = videoSource(lesson);

  return (
    <div className="learn">
      <div className="learn__bar section--dark">
        <div className="learn__bar-inner">
          <Link to={isStudent ? '/my-courses' : `/courses/${slug}`} className="learn__back" aria-label="Voltar">
            <ChevronLeft size={20} />
          </Link>
          <strong className="learn__course">{course.title}</strong>
          {isStudent && (
            <div className="learn__progress" title={`${doneCount} de ${total} aulas concluídas`}>
              <div className="progress progress--dark">
                <span style={{ width: `${percent}%` }} />
              </div>
              <span>{percent}%</span>
            </div>
          )}
        </div>
      </div>

      <div className="learn__layout">
        <div className="learn__main">
          <div className="learn__stage">
            {lessonError ? (
              <div className="learn__placeholder">
                <AlertCircle /> {lessonError}
              </div>
            ) : !lesson ? (
              <div className="learn__placeholder">
                <span className="spinner" />
              </div>
            ) : source ? (
              <VideoPlayer source={source} onEnded={onEnded} title={lesson.title} />
            ) : lesson.video_url ? (
              <div className="learn__placeholder">
                <a href={lesson.video_url} target="_blank" rel="noreferrer" className="btn btn--light">
                  Abrir vídeo <ExternalLink size={16} />
                </a>
              </div>
            ) : (
              <div className="learn__placeholder">
                <PlayCircle /> Esta aula não tem vídeo. Veja a descrição e os materiais abaixo.
              </div>
            )}

            {autoNext && next && (
              <div className="learn__next-overlay">
                <span>Aula concluída</span>
                <strong>A seguir: {next.title}</strong>
                <div className="cta__actions">
                  <button type="button" className="btn btn--accent" onClick={() => goTo(next)}>
                    Próxima aula <ChevronRight size={18} />
                  </button>
                  <button type="button" className="btn btn--ghost-light" onClick={() => setAutoNext(false)}>
                    Ficar aqui
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="container-narrow learn__content">
            <div className="learn__title-row">
              <div>
                <span className="eyebrow">
                  Aula {currentIndex + 1} de {total}
                </span>
                <h1 className="h2">{lesson?.title || '…'}</h1>
              </div>
              {isStudent && lesson && (
                <button
                  type="button"
                  className={`btn btn--sm ${completed.has(lesson.id) ? 'btn--done' : 'btn--outline'}`}
                  onClick={() => setDone(lesson.id, !completed.has(lesson.id))}
                  disabled={toggling}
                >
                  {completed.has(lesson.id) ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                  {completed.has(lesson.id) ? 'Concluída' : 'Marcar como concluída'}
                </button>
              )}
            </div>

            <div className="learn__nav">
              <button type="button" className="btn btn--outline btn--sm" disabled={!prev} onClick={() => prev && goTo(prev)}>
                <ChevronLeft size={16} /> Anterior
              </button>
              <button type="button" className="btn btn--sm" disabled={!next} onClick={() => next && goTo(next)}>
                Próxima <ChevronRight size={16} />
              </button>
            </div>

            <div className="tabs" role="tablist" ref={tabsRef}>
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.key}
                  className="tab"
                  onClick={() => selectTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="tab-panel" role="tabpanel">
              {tab === 'overview' && lesson && (
                <div className="stack">
                  {lesson.description ? <p className="prose">{lesson.description}</p> : <p className="muted">Sem descrição.</p>}
                  {lesson.attachment_url && (
                    <a href={lesson.attachment_url} className="material" target="_blank" rel="noreferrer">
                      <Download aria-hidden="true" />
                      <span>
                        <strong>Material de apoio</strong>
                        <small>Descarregar o ficheiro desta aula</small>
                      </span>
                    </a>
                  )}
                </div>
              )}
              {tab === 'questions' && lesson && <Questions lesson={lesson} highlight={highlight} canManage={canManage} />}
              {tab === 'announcements' && <Announcements courseId={course.id} />}
            </div>
          </div>
        </div>

        <aside className="learn__aside" aria-label="Conteúdo do curso">
          <div className="learn__aside-head">
            <strong>Conteúdo do curso</strong>
            <span className="muted small">
              {doneCount}/{total} concluídas
            </span>
          </div>
          <ol className="learn__lessons">
            {lessons.map((l, i) => {
              const active = String(l.id) === String(lessonId);
              const done = completed.has(l.id);
              return (
                <li key={l.id}>
                  <Link
                    to={`/learn/${slug}/lessons/${l.id}`}
                    className={`learn__lesson ${active ? 'is-active' : ''}`}
                    aria-current={active ? 'true' : undefined}
                  >
                    <span className={`learn__check ${done ? 'is-done' : ''}`} aria-label={done ? 'Concluída' : 'Por ver'}>
                      {done ? <CheckCircle2 size={18} /> : <span>{i + 1}</span>}
                    </span>
                    <span className="learn__lesson-title">{l.title}</span>
                    {active && <PlayCircle size={16} className="learn__playing" aria-hidden="true" />}
                  </Link>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
