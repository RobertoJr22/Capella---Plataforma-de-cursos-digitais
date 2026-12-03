import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CalendarDays, CheckCircle2, Lock, PlayCircle, ShieldCheck, UserRound } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CourseCover } from '../components/CourseCard';
import { EmptyState, Modal, PageLoading } from '../components/ui';
import NotFound from './NotFound';
import useReveal from '../hooks/useReveal';
import { formatDate, formatKz, isFree, plural } from '../utils/format';
import VideoPlayer, { videoSource } from '../components/VideoPlayer';

const ACCESS = ['active', 'completed'];

/** Pré-visualização de uma aula gratuita (is_preview) */
function PreviewModal({ lessonId, onClose }) {
  const [lesson, setLesson] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/lessons/${lessonId}`)
      .then(({ data }) => setLesson(data))
      .catch((err) => setError(errorMessage(err)));
  }, [lessonId]);

  const source = videoSource(lesson);

  return (
    <Modal title={lesson ? lesson.title : 'Pré-visualização'} onClose={onClose}>
      {error && <div className="alert alert--danger">{error}</div>}
      {!lesson && !error && <PageLoading />}
      {lesson && (
        source ? (
          <VideoPlayer source={source} autoPlay title={lesson.title} />
        ) : (
          <div className="video-frame">
            {lesson.video_url ? (
              <a href={lesson.video_url} target="_blank" rel="noreferrer" className="btn btn--light">
                Abrir vídeo
              </a>
            ) : (
              <p className="muted">Esta aula ainda não tem vídeo.</p>
            )}
          </div>
        )
      )}
    </Modal>
  );
}

/** Caixa de compra: a ação muda conforme o estado do utilizador */
function PurchaseBox({ course, onEnrolled }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const free = isFree(course);
  const hasAccess = course.enrollment && ACCESS.includes(course.enrollment.status);
  const [methods, setMethods] = useState([]);

  // métodos de pagamento ativos (os que já têm dados configurados)
  useEffect(() => {
    if (free) return;
    api
      .get('/payment-methods')
      .then(({ data }) => setMethods(data.methods.map((m) => m.label.toLowerCase())))
      .catch(() => {});
  }, [free]);

  const methodsText =
    methods.length > 1 ? `${methods.slice(0, -1).join(', ')} ou ${methods[methods.length - 1]}` : methods[0] || '';
  const manages = user && (user.role === 'admin' || user.id === course.instructor_id);

  const enroll = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post(`/courses/${course.id}/enroll`);
      onEnrolled();
      navigate(`/learn/${course.slug}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  let action;
  if (hasAccess) {
    action = (
      <Link to={`/learn/${course.slug}`} className="btn btn--accent btn--block">
        Continuar a aprender
      </Link>
    );
  } else if (manages) {
    action = (
      <Link to={user.role === 'admin' ? `/admin/courses/${course.id}` : `/instructor/courses/${course.id}`} className="btn btn--block">
        Gerir curso
      </Link>
    );
  } else if (!user) {
    action = (
      <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="btn btn--block">
        {free ? 'Entrar para começar' : 'Entrar para comprar'}
      </Link>
    );
  } else if (course.enrollment?.status === 'revoked') {
    action = <div className="alert alert--warning">O seu acesso a este curso foi suspenso. Contacte-nos.</div>;
  } else if (free) {
    action = (
      <button type="button" className="btn btn--accent btn--block" onClick={enroll} disabled={busy}>
        {busy ? 'A inscrever…' : 'Inscrever-me gratuitamente'}
      </button>
    );
  } else if (course.open_order) {
    action = (
      <>
        <div className="alert alert--warning">
          <AlertCircle /> Tem a encomenda {course.open_order.reference} em curso.
        </div>
        <Link to={`/orders/${course.open_order.id}`} className="btn btn--block">
          Ver encomenda
        </Link>
      </>
    );
  } else {
    action = (
      <Link to={`/checkout/${course.slug}`} className="btn btn--accent btn--block">
        Comprar curso
      </Link>
    );
  }

  return (
    <aside className="purchase-card">
      <div className="purchase-card__media">
        {course.thumbnail_url ? <img src={course.thumbnail_url} alt="" /> : <CourseCover title={course.title} />}
      </div>
      <div className="purchase-card__body">
        <span className={`purchase-card__price ${free ? 'price--free' : ''}`}>{free ? 'Gratuito' : formatKz(course.price)}</span>
        {error && <div className="alert alert--danger">{error}</div>}
        {action}
        {!free && !hasAccess && (
          <p className="purchase-card__note">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              {methodsText ? `Pagamento por ${methodsText}. ` : 'Pagamento manual, confirmado pela nossa equipa. '}
              Acesso libertado após confirmação.
            </span>
          </p>
        )}
        <ul className="check-list">
          <li>
            <CheckCircle2 aria-hidden="true" /> {plural(course.lessons_count ?? course.lessons?.length ?? 0, 'aula', 'aulas')} em vídeo
          </li>
          <li>
            <CheckCircle2 aria-hidden="true" /> Acesso sem limite de tempo
          </li>
          <li>
            <CheckCircle2 aria-hidden="true" /> Dúvidas respondidas pelos professores
          </li>
        </ul>
      </div>
    </aside>
  );
}

export default function CourseDetail() {
  const { slug } = useParams();
  const ref = useReveal();
  const [course, setCourse] = useState(null);
  const [status, setStatus] = useState('loading');
  const [preview, setPreview] = useState(null);

  const load = useCallback(() => {
    api
      .get(`/courses/${slug}`)
      .then(({ data }) => {
        setCourse(data);
        setStatus('ok');
      })
      .catch((err) => setStatus(err.response?.status === 404 ? 'missing' : 'error'));
  }, [slug]);

  useEffect(() => {
    setStatus('loading');
    load();
  }, [load]);

  useEffect(() => {
    if (course) document.title = `${course.title} · Capella Studio`;
    return () => {
      document.title = 'Capella Studio';
    };
  }, [course]);

  if (status === 'loading') return <PageLoading />;
  if (status === 'missing') return <NotFound />;
  if (status === 'error') {
    return (
      <div className="container section">
        <EmptyState icon={AlertCircle} title="Não foi possível carregar o curso" text="Verifique a ligação e tente novamente." />
      </div>
    );
  }

  const lessons = course.lessons || [];

  return (
    <div ref={ref}>
      <section className="course-hero section--dark blueprint">
        <div className="container course-hero__grid">
          <div className="course-hero__copy">
            <nav className="breadcrumb" aria-label="Caminho">
              <Link to="/">Início</Link> <span aria-hidden="true">/</span> <Link to="/courses">Cursos</Link>
            </nav>
            {course.status !== 'published' && <span className="badge badge--glass">Pré-visualização · {course.status}</span>}
            <h1 className="display">{course.title}</h1>
            <div className="course-hero__meta">
              {course.instructor?.name && (
                <span>
                  <UserRound aria-hidden="true" /> {course.instructor.name}
                </span>
              )}
              <span>
                <PlayCircle aria-hidden="true" /> {plural(lessons.length, 'aula', 'aulas')}
              </span>
              {course.published_at && (
                <span>
                  <CalendarDays aria-hidden="true" /> {formatDate(course.published_at)}
                </span>
              )}
            </div>
          </div>
          <PurchaseBox course={course} onEnrolled={load} />
        </div>
      </section>

      <section className="section">
        <div className="container course-body">
          <div className="course-body__main">
            <div className="stack reveal">
              <span className="eyebrow">Sobre o curso</span>
              <p className="prose">{course.description}</p>
            </div>

            <div className="stack reveal">
              <h2 className="h3">Conteúdo do curso</h2>
              <div className="curriculum">
                <div className="curriculum__head">
                  Aulas <span>{plural(lessons.length, 'aula', 'aulas')}</span>
                </div>
                {lessons.length === 0 ? (
                  <p className="lesson-row muted">As aulas serão publicadas em breve.</p>
                ) : (
                  <ol>
                    {lessons.map((l, i) => (
                      <li key={l.id} className="lesson-row">
                        <span className="lesson-row__num">{i + 1}</span>
                        <span className="lesson-row__title">{l.title}</span>
                        {l.is_preview ? (
                          <button type="button" className="lesson-row__preview" onClick={() => setPreview(l.id)}>
                            <PlayCircle size={16} aria-hidden="true" /> Ver amostra
                          </button>
                        ) : (
                          <Lock className="lock" aria-label="Disponível após inscrição" />
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            {course.instructor && (
              <div className="stack reveal">
                <h2 className="h3">Professor</h2>
                <div className="instructor-card">
                  <span className="avatar" aria-hidden="true">
                    {course.instructor.name.charAt(0)}
                  </span>
                  <div>
                    <strong>{course.instructor.name}</strong>
                    <p className="muted">Arquiteto(a) da equipa Capella Studio</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {preview && <PreviewModal lessonId={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
