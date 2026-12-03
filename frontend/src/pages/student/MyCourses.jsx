import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BookOpen, CheckCircle2, PlayCircle } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { CourseCover } from '../../components/CourseCard';
import { EmptyState } from '../../components/ui';
import { CourseCardSkeleton } from '../../components/CourseCard';
import { plural, firstName } from '../../utils/format';

const FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'progress', label: 'Em curso' },
  { key: 'done', label: 'Concluídos' },
];

export default function MyCourses() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState(null);
  const [openOrders, setOpenOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/enrollments')
      .then(({ data }) => setEnrollments(data.filter((e) => e.status !== 'revoked')))
      .catch((err) => setError(errorMessage(err)));
    api
      .get('/orders')
      .then(({ data }) => setOpenOrders(data.data.filter((o) => ['awaiting_payment', 'under_review', 'rejected'].includes(o.status))))
      .catch(() => {});
  }, []);

  const isDone = (e) => e.status === 'completed' || (e.total_lessons > 0 && e.progress_percent >= 100);
  const list = (enrollments || []).filter((e) => (filter === 'all' ? true : filter === 'done' ? isDone(e) : !isDone(e)));

  return (
    <section className="section app-page">
      <div className="container stack-lg">
        <div className="section-header--split section-header" style={{ marginBottom: 0 }}>
          <div className="stack">
            <span className="eyebrow">Olá, {firstName(user.name)}</span>
            <h1 className="h2">Os meus cursos</h1>
          </div>
          {enrollments && enrollments.length > 0 && (
            <div className="chips" role="group" aria-label="Filtrar cursos">
              {FILTERS.map((f) => (
                <button key={f.key} type="button" className="chip" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {openOrders.map((o) => (
          <Link key={o.id} to={`/orders/${o.id}`} className={`alert ${o.status === 'rejected' ? 'alert--danger' : 'alert--warning'} alert--link`}>
            <AlertCircle />
            <span>
              <strong>{o.course?.title}</strong> —{' '}
              {o.status === 'awaiting_payment' && 'aguarda o seu pagamento e comprovativo.'}
              {o.status === 'under_review' && 'estamos a verificar o seu pagamento.'}
              {o.status === 'rejected' && 'o comprovativo foi rejeitado. Envie um novo.'} Ver encomenda →
            </span>
          </Link>
        ))}

        {error && <div className="alert alert--danger">{error}</div>}

        {!enrollments && !error && (
          <div className="grid grid--3">
            {[0, 1, 2].map((i) => (
              <CourseCardSkeleton key={i} />
            ))}
          </div>
        )}

        {enrollments && enrollments.length === 0 && (
          <EmptyState
            icon={BookOpen}
            title="Ainda não está inscrito em nenhum curso"
            text="Explore o catálogo e comece por um dos cursos gratuitos."
            action={
              <Link to="/courses" className="btn btn--accent">
                Explorar cursos
              </Link>
            }
          />
        )}

        {enrollments && enrollments.length > 0 && list.length === 0 && (
          <p className="muted">Nenhum curso nesta categoria.</p>
        )}

        <div className="grid grid--3">
          {list.map((e) => {
            const c = e.course;
            const done = isDone(e);
            return (
              <article key={e.id} className="course-card my-course">
                <Link to={`/learn/${c.slug}`} className="course-card__media" aria-label={`Continuar ${c.title}`}>
                  {c.thumbnail_url ? <img src={c.thumbnail_url} alt="" /> : <CourseCover title={c.title} />}
                  <span className="my-course__play" aria-hidden="true">
                    <PlayCircle />
                  </span>
                </Link>
                <div className="course-card__body">
                  <h2 className="course-card__title">
                    <Link to={`/learn/${c.slug}`}>{c.title}</Link>
                  </h2>
                  <span className="muted small">{c.instructor?.name}</span>
                  <div className="progress" role="progressbar" aria-valuenow={e.progress_percent} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso">
                    <span style={{ width: `${e.progress_percent}%` }} />
                  </div>
                  <div className="course-card__footer">
                    <span className="small muted">
                      {done ? (
                        <span className="text-success">
                          <CheckCircle2 size={14} /> Concluído
                        </span>
                      ) : (
                        `${e.completed_lessons} de ${plural(e.total_lessons, 'aula', 'aulas')} · ${e.progress_percent}%`
                      )}
                    </span>
                    <Link to={`/learn/${c.slug}`} className="link-arrow">
                      {e.completed_lessons > 0 ? 'Continuar' : 'Começar'}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
