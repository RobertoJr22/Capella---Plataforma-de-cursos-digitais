import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2 } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { EmptyState, PageHeader } from '../components/ui';
import ProjectCard, { ProjectCardSkeleton } from '../components/ProjectCard';
import useReveal from '../hooks/useReveal';

export default function Portfolio() {
  const ref = useReveal();
  const [params, setParams] = useSearchParams();
  const category = params.get('tipo') || '';
  const [result, setResult] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setResult(null);
    setError('');
    api
      .get('/portfolio', { params: { category: category || undefined } })
      .then(({ data }) => {
        if (!alive) return;
        setResult(data.data);
        // os filtros vêm sempre da lista completa, para não desaparecerem ao filtrar
        if (!category) setCategories(data.categories);
      })
      .catch((err) => alive && setError(errorMessage(err)));
    return () => {
      alive = false;
    };
  }, [category]);

  // ao abrir já filtrado, carrega também os filtros
  useEffect(() => {
    if (!category || categories.length) return;
    api
      .get('/portfolio')
      .then(({ data }) => setCategories(data.categories))
      .catch(() => {});
  }, [category, categories.length]);

  const total = categories.reduce((n, c) => n + c.count, 0);

  return (
    <>
      <PageHeader
        eyebrow="Portfólio"
        title={
          <>
            Os nossos <span className="italic-accent">trabalhos</span>
          </>
        }
        lead="Alguns dos projetos, interiores e plantas que fizemos. Escolha um trabalho para ver as imagens e saber mais."
        crumbs={[{ label: 'Portfólio' }]}
      />

      <section className="section section--tight" ref={ref}>
        <div className="container">
          {categories.length > 1 && (
            <div className="portfolio-toolbar">
              <div className="chips" role="group" aria-label="Filtrar por tipo de trabalho">
                <button type="button" className="chip" aria-pressed={!category} onClick={() => setParams({}, { replace: true })}>
                  Todos <span className="chip__count">{total}</span>
                </button>
                {categories.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    className="chip"
                    aria-pressed={category === c.key}
                    onClick={() => setParams({ tipo: c.key }, { replace: true })}
                  >
                    {c.label} <span className="chip__count">{c.count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="alert alert--danger" role="alert">
              {error}
            </div>
          )}

          {!error && result && result.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="Ainda não há trabalhos aqui"
              text="Estamos a juntar as fotografias dos nossos projetos. Entretanto, fale connosco sobre o seu."
              action={
                <Link to="/contact" className="btn">
                  Fale connosco
                </Link>
              }
            />
          ) : (
            !error && (
              <div className="grid grid--3 portfolio-grid" aria-busy={!result}>
                {result
                  ? result.map((p, i) => <ProjectCard key={p.id} project={p} style={{ '--delay': `${(i % 3) * 0.08}s` }} />)
                  : [0, 1, 2, 3, 4, 5].map((i) => <ProjectCardSkeleton key={i} />)}
              </div>
            )
          )}
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="cta">
            <div className="stack">
              <span className="eyebrow">Orçamento gratuito</span>
              <h2 className="h2">Quer um projeto destes para si?</h2>
              <p className="lead">Conte-nos o que precisa e respondemos com uma proposta.</p>
            </div>
            <div className="cta__actions">
              <Link to="/contact?subject=architecture_project" className="btn">
                Pedir orçamento <ArrowRight className="icon-shift" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
