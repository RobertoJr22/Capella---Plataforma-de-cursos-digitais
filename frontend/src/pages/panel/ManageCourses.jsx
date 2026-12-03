import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, PlayCircle, Plus, Users } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { CourseCover } from '../../components/CourseCard';
import { EmptyState, PageLoading } from '../../components/ui';
import { CourseStatus, PanelHeader, Pager, panelBase } from '../../components/PanelLayout';
import { formatKz, isFree, firstName } from '../../utils/format';

const FILTERS = [
  { key: '', label: 'Todos' },
  { key: 'draft', label: 'Rascunhos' },
  { key: 'in_review', label: 'Em revisão' },
  { key: 'published', label: 'Publicados' },
];

export default function ManageCourses() {
  const { user } = useAuth();
  const base = panelBase(user);
  const admin = user.role === 'admin';
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const setStatus = (v) => setParams(v ? { status: v } : {}, { replace: true });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setResult(null);
    api
      .get('/manage/courses', { params: { status: status || undefined, page } })
      .then(({ data }) => setResult(data))
      .catch((err) => setError(errorMessage(err)));
  }, [status, page]);

  return (
    <div className="stack-lg">
      <PanelHeader eyebrow={admin ? 'Administração' : `Olá, ${firstName(user.name)}`} title={admin ? 'Cursos' : 'Os meus cursos'}>
        <Link to={`${base}/courses/new`} className="btn btn--accent btn--sm">
          <Plus size={16} /> Novo curso
        </Link>
      </PanelHeader>

      <div className="chips chips--wrap" role="group" aria-label="Filtrar por estado">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className="chip"
            aria-pressed={status === f.key}
            onClick={() => {
              setStatus(f.key);
              setPage(1);
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert--danger">{error}</div>}
      {!result && !error && <PageLoading />}
      {result && result.data.length === 0 && (
        <EmptyState
          icon={BookOpen}
          title="Nenhum curso aqui"
          text={admin ? 'Crie um curso ou altere o filtro.' : 'Crie o seu primeiro curso: comece pelo título e descrição, depois adicione as aulas.'}
          action={
            <Link to={`${base}/courses/new`} className="btn">
              Criar curso
            </Link>
          }
        />
      )}

      {result && result.data.length > 0 && (
        <ul className="list-card">
          {result.data.map((c) => (
            <li key={c.id}>
              <Link to={`${base}/courses/${c.id}`} className="manage-row">
                <div className="manage-row__thumb">
                  {c.thumbnail_url ? <img src={c.thumbnail_url} alt="" /> : <CourseCover title={c.title} />}
                </div>
                <div className="manage-row__main">
                  <strong>{c.title}</strong>
                  <span className="muted small">
                    {admin && `${c.instructor?.name} · `}
                    <PlayCircle size={14} /> {c.lessons_count} aulas · <Users size={14} /> {c.enrollments_count} alunos
                  </span>
                </div>
                <span className="manage-row__price">{isFree(c) ? 'Gratuito' : formatKz(c.price)}</span>
                <CourseStatus status={c.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pager result={result} page={page} onPage={setPage} />
    </div>
  );
}
