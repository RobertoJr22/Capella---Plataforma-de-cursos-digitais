import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, SearchX } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import CourseCard, { CourseCardSkeleton } from '../components/CourseCard';
import { EmptyState, PageHeader } from '../components/ui';
import useReveal from '../hooks/useReveal';

export default function Courses() {
  const ref = useReveal();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const free = params.get('free') === '1';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [term, setTerm] = useState(q);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  // pesquisa com atraso (debounce) enquanto escreve
  useEffect(() => {
    const t = setTimeout(() => {
      if (term.trim() !== q) update({ q: term.trim(), page: '' });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  useEffect(() => {
    let alive = true;
    setResult(null);
    setError('');
    api
      .get('/courses', { params: { q: q || undefined, free: free ? 1 : undefined, page, per_page: 9 } })
      .then(({ data }) => alive && setResult(data))
      .catch((err) => alive && setError(errorMessage(err)));
    return () => {
      alive = false;
    };
  }, [q, free, page]);

  const goTo = (p) => {
    update({ page: p > 1 ? String(p) : '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <PageHeader
        eyebrow="Formação"
        title={
          <>
            Cursos <span className="italic-accent">online</span>
          </>
        }
        lead="Cursos dados pelos arquitetos da KAPELLA Studio. Faz as aulas quando quiser e pode tirar dúvidas em cada uma."
        crumbs={[{ label: 'Cursos' }]}
      />

      <section className="section section--tight" ref={ref}>
        <div className="container">
          <div className="catalog-toolbar">
            <label className="input-icon">
              <span className="sr-only">Pesquisar cursos</span>
              <Search aria-hidden="true" />
              <input
                type="search"
                className="input"
                placeholder="Pesquisar cursos…"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </label>
            <div className="chips" role="group" aria-label="Filtrar por preço">
              <button type="button" className="chip" aria-pressed={!free} onClick={() => update({ free: '', page: '' })}>
                Todos
              </button>
              <button type="button" className="chip" aria-pressed={free} onClick={() => update({ free: '1', page: '' })}>
                Gratuitos
              </button>
            </div>
          </div>

          {error && (
            <div className="alert alert--danger" role="alert">
              {error}
            </div>
          )}

          {!error && result && result.data.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Nenhum curso encontrado"
              text={q || free ? 'Experimente outra pesquisa ou remova os filtros.' : 'Ainda não há cursos disponíveis. Estamos a preparar os primeiros.'}
              action={
                (q || free) && (
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => {
                      setTerm('');
                      setParams({}, { replace: true });
                    }}
                  >
                    Limpar filtros
                  </button>
                )
              }
            />
          ) : (
            !error && (
              <div className="grid grid--3" aria-busy={!result}>
                {result
                  ? result.data.map((c, i) => <CourseCard key={c.id} course={c} style={{ '--delay': `${(i % 3) * 0.08}s` }} />)
                  : [0, 1, 2, 3, 4, 5].map((i) => <CourseCardSkeleton key={i} />)}
              </div>
            )
          )}

          {result && result.last_page > 1 && (
            <nav className="pagination" aria-label="Paginação">
              <button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => goTo(page - 1)}>
                <ChevronLeft size={16} /> Anterior
              </button>
              <span>
                {result.current_page} / {result.last_page}
              </span>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                disabled={page >= result.last_page}
                onClick={() => goTo(page + 1)}
              >
                Seguinte <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </div>
      </section>
    </>
  );
}
