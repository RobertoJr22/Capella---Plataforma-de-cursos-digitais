import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, MessageCircleQuestion } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { EmptyState, PageLoading } from '../../components/ui';
import { PanelHeader, Pager } from '../../components/PanelLayout';
import { timeAgo } from '../../utils/format';

/**
 * Dúvidas dos alunos nos cursos do instrutor (admin: todas).
 * Responder abre a aula na sala de aula, com a dúvida destacada.
 */
export default function QuestionsInbox() {
  const [unanswered, setUnanswered] = useState(true);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setResult(null);
    api
      .get('/manage/questions', { params: { unanswered: unanswered ? 1 : undefined, page } })
      .then(({ data }) => setResult(data))
      .catch((err) => setError(errorMessage(err)));
  }, [unanswered, page]);

  return (
    <div className="stack-lg">
      <PanelHeader eyebrow="Alunos" title="Dúvidas">
        <div className="chips" role="group" aria-label="Filtrar">
          <button type="button" className="chip" aria-pressed={unanswered} onClick={() => { setUnanswered(true); setPage(1); }}>
            Por responder
          </button>
          <button type="button" className="chip" aria-pressed={!unanswered} onClick={() => { setUnanswered(false); setPage(1); }}>
            Todas
          </button>
        </div>
      </PanelHeader>

      {error && <div className="alert alert--danger">{error}</div>}
      {!result && !error && <PageLoading />}
      {result && result.data.length === 0 && (
        <EmptyState
          icon={MessageCircleQuestion}
          title={unanswered ? 'Nenhuma dúvida por responder' : 'Ainda não há dúvidas'}
          text="Quando um aluno pergunta numa aula, recebe uma notificação e a dúvida aparece aqui."
        />
      )}

      {result && result.data.length > 0 && (
        <ul className="list-card">
          {result.data.map((q) => (
            <li key={q.id}>
              <Link
                to={`/learn/${q.lesson?.course?.slug || q.lesson?.course_id}/lessons/${q.lesson_id}?question=${q.id}`}
                className="list-row"
              >
                <div className="list-row__main">
                  <strong className="clamp-2">{q.body}</strong>
                  <span className="muted">
                    {q.user?.name} · {q.lesson?.course?.title} › {q.lesson?.title} · {timeAgo(q.created_at)}
                  </span>
                </div>
                <span className={`status ${q.answers_count ? 'status--success' : 'status--warning'}`}>
                  {q.answers_count ? `${q.answers_count} resposta${q.answers_count > 1 ? 's' : ''}` : 'Por responder'}
                </span>
                <span className="link-arrow nowrap">Responder</span>
                <ChevronRight size={18} className="list-row__chevron" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pager result={result} page={page} onPage={setPage} />
    </div>
  );
}
