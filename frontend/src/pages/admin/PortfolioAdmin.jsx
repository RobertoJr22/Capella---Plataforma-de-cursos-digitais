import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Images, Plus } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { EmptyState, PageLoading } from '../../components/ui';
import { PanelHeader } from '../../components/PanelLayout';
import { ProjectCover } from '../../components/ProjectCard';
import { plural } from '../../utils/format';

export default function PortfolioAdmin() {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/projects')
      .then(({ data }) => setProjects(data))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <div className="stack-lg">
      <PanelHeader eyebrow="Administração" title="Portfólio">
        <a href="/portfolio" target="_blank" rel="noreferrer" className="btn btn--outline btn--sm">
          Ver no site
        </a>
        <Link to="/admin/portfolio/new" className="btn btn--accent btn--sm">
          <Plus size={16} /> Novo trabalho
        </Link>
      </PanelHeader>

      <p className="muted">
        Os trabalhos publicados aparecem na página Portfólio do site, pela ordem desta lista. A primeira imagem de cada
        trabalho é a capa.
      </p>

      {error && <div className="alert alert--danger">{error}</div>}
      {!projects && !error && <PageLoading />}

      {projects && projects.length === 0 && (
        <EmptyState
          icon={Building2}
          title="Ainda não há trabalhos"
          text="Crie o primeiro: escreva o título e o tipo de trabalho, depois junte as fotografias."
          action={
            <Link to="/admin/portfolio/new" className="btn">
              Criar trabalho
            </Link>
          }
        />
      )}

      {projects && projects.length > 0 && (
        <ul className="list-card">
          {projects.map((p) => (
            <li key={p.id}>
              <Link to={`/admin/portfolio/${p.id}`} className="manage-row">
                <div className="manage-row__thumb">
                  {p.cover ? <img src={p.cover.url} alt="" /> : <ProjectCover category={p.category} />}
                </div>
                <div className="manage-row__main">
                  <strong>{p.title}</strong>
                  <span className="muted small">
                    {[p.category_label, p.location, p.year].filter(Boolean).join(' · ')}
                  </span>
                </div>
                <span className="muted small manage-row__price">
                  <Images size={14} aria-hidden="true" /> {plural(p.images_count, 'imagem', 'imagens')}
                </span>
                <span className={`status status--${p.is_published ? 'success' : 'neutral'}`}>
                  {p.is_published ? 'Publicado' : 'Escondido'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
