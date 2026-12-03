import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, CalendarDays, Expand, LayoutGrid, MapPin, Ruler, Tag } from 'lucide-react';
import api from '../api/client';
import { EmptyState, PageLoading } from '../components/ui';
import { ProjectCover } from '../components/ProjectCard';
import Lightbox from '../components/Lightbox';
import NotFound from './NotFound';
import useReveal from '../hooks/useReveal';

export default function ProjectDetail() {
  const { slug } = useParams();
  const ref = useReveal();
  const [project, setProject] = useState(null);
  const [status, setStatus] = useState('loading');
  const [open, setOpen] = useState(null); // índice da imagem aberta

  useEffect(() => {
    setStatus('loading');
    setOpen(null);
    api
      .get(`/portfolio/${slug}`)
      .then(({ data }) => {
        setProject(data);
        setStatus('ok');
        window.scrollTo({ top: 0, behavior: 'instant' });
      })
      .catch((err) => setStatus(err.response?.status === 404 ? 'missing' : 'error'));
  }, [slug]);

  useEffect(() => {
    if (project) document.title = `${project.title} · Portfólio · KAPELLA Studio`;
    return () => {
      document.title = 'KAPELLA Studio';
    };
  }, [project]);

  if (status === 'loading') return <PageLoading />;
  if (status === 'missing') return <NotFound />;
  if (status === 'error') {
    return (
      <div className="container section">
        <EmptyState icon={AlertCircle} title="Não foi possível abrir este trabalho" text="Verifique a ligação e tente novamente." />
      </div>
    );
  }

  const images = project.images || [];
  const [cover, ...rest] = images;
  const paragraphs = (project.description || '').split(/\n\s*\n/).filter((p) => p.trim());
  const facts = [
    { icon: Tag, label: 'Tipo', value: project.category_label },
    project.location && { icon: MapPin, label: 'Local', value: project.location },
    project.year && { icon: CalendarDays, label: 'Ano', value: project.year },
    project.area_m2 && { icon: Ruler, label: 'Área', value: `${project.area_m2.toLocaleString('pt-PT')} m²` },
  ].filter(Boolean);

  return (
    <div ref={ref}>
      <section className="project-hero section--dark blueprint">
        <div className="container project-hero__inner">
          <nav className="breadcrumb" aria-label="Caminho">
            <Link to="/">Início</Link> <span aria-hidden="true">/</span> <Link to="/portfolio">Portfólio</Link>
          </nav>
          {!project.is_published && <span className="badge badge--glass">Não publicado (só o admin vê)</span>}
          <span className="eyebrow">{project.category_label}</span>
          <h1 className="display">{project.title}</h1>
          {project.summary && <p className="lead">{project.summary}</p>}

          <dl className="project-facts">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label}>
                <dt>
                  <Icon aria-hidden="true" /> {label}
                </dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container project-body">
          <div className="project-cover-frame reveal">
            {cover ? (
              <button type="button" className="project-shot project-shot--main" onClick={() => setOpen(0)} aria-label="Ver imagem em ecrã inteiro">
                <img src={cover.url} alt={cover.caption || project.title} />
                <span className="project-shot__zoom" aria-hidden="true">
                  <Expand size={18} />
                </span>
              </button>
            ) : (
              <ProjectCover category={project.category} className="project-cover--large" />
            )}
            {cover?.caption && <p className="project-shot__caption">{cover.caption}</p>}
          </div>

          {paragraphs.length > 0 && (
            <div className="project-text reveal">
              <span className="eyebrow">Sobre o trabalho</span>
              {paragraphs.map((p, i) => (
                <p key={i} className={i === 0 ? 'lead' : undefined}>
                  {p}
                </p>
              ))}
            </div>
          )}

          {rest.length > 0 && (
            <div className="stack reveal">
              <h2 className="h3 project-gallery__title">
                <LayoutGrid size={20} aria-hidden="true" /> Galeria <span className="muted">· {images.length} imagens</span>
              </h2>
              <div className="project-gallery">
                {rest.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    className="project-shot"
                    onClick={() => setOpen(i + 1)}
                    aria-label={img.caption ? `Ver imagem: ${img.caption}` : `Ver imagem ${i + 2}`}
                  >
                    <img src={img.url} alt={img.caption || ''} loading="lazy" />
                    {img.caption && <span className="project-shot__label">{img.caption}</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(project.previous || project.next) && (
            <nav className="project-pager" aria-label="Outros trabalhos">
              {project.previous ? (
                <Link to={`/portfolio/${project.previous.slug}`} className="project-pager__link">
                  <span className="muted small">
                    <ArrowLeft size={14} aria-hidden="true" /> Trabalho anterior
                  </span>
                  <strong>{project.previous.title}</strong>
                </Link>
              ) : (
                <span />
              )}
              {project.next && (
                <Link to={`/portfolio/${project.next.slug}`} className="project-pager__link project-pager__link--next">
                  <span className="muted small">
                    Trabalho seguinte <ArrowRight size={14} aria-hidden="true" />
                  </span>
                  <strong>{project.next.title}</strong>
                </Link>
              )}
            </nav>
          )}

          <div className="cta reveal">
            <div className="stack">
              <span className="eyebrow">Orçamento gratuito</span>
              <h2 className="h2">Tem um projeto parecido?</h2>
              <p className="lead">Fale connosco e diga-nos o que precisa.</p>
            </div>
            <div className="cta__actions">
              <Link to="/contact?subject=architecture_project" className="btn">
                Pedir orçamento <ArrowRight className="icon-shift" />
              </Link>
              <Link to="/portfolio" className="btn btn--outline">
                Ver todos os trabalhos
              </Link>
            </div>
          </div>
        </div>
      </section>

      {open != null && images.length > 0 && (
        <Lightbox images={images} index={open} onChange={setOpen} onClose={() => setOpen(null)} title={project.title} />
      )}
    </div>
  );
}
