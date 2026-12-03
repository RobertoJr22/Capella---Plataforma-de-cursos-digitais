import { Link } from 'react-router-dom';
import { ArrowUpRight, Images, MapPin } from 'lucide-react';

/** Desenho de linhas usado quando o trabalho ainda não tem fotografias (um por tipo de trabalho) */
const DRAWINGS = {
  residential: (
    <>
      <path d="M90 190 V110 L200 50 L310 110 V190" />
      <line x1="60" y1="190" x2="340" y2="190" />
      <rect x="125" y="125" width="40" height="40" />
      <rect x="235" y="125" width="40" height="40" />
      <rect x="185" y="140" width="30" height="50" />
      <line x1="40" y1="215" x2="360" y2="215" strokeDasharray="4 6" />
    </>
  ),
  commercial: (
    <>
      <rect x="110" y="40" width="180" height="150" />
      {[70, 100, 130].map((y) => (
        <line key={y} x1="110" y1={y} x2="290" y2={y} />
      ))}
      {[155, 200, 245].map((x) => (
        <line key={x} x1={x} y1="40" x2={x} y2="160" />
      ))}
      <rect x="170" y="160" width="60" height="30" />
      <line x1="60" y1="190" x2="340" y2="190" />
    </>
  ),
  interior: (
    <>
      <rect x="70" y="50" width="260" height="150" />
      <rect x="95" y="130" width="110" height="45" rx="6" />
      <rect x="95" y="115" width="110" height="18" rx="6" />
      <circle cx="265" cy="150" r="25" />
      <line x1="230" y1="50" x2="230" y2="95" />
      <path d="M210 95 h40 l-8 -20 h-24 z" />
      <path d="M70 120 A 40 40 0 0 1 110 80" strokeDasharray="3 5" />
    </>
  ),
  plans: (
    <>
      <rect x="70" y="40" width="260" height="170" />
      <line x1="70" y1="120" x2="210" y2="120" />
      <line x1="210" y1="40" x2="210" y2="210" />
      <line x1="210" y1="150" x2="330" y2="150" />
      <path d="M210 120 A 30 30 0 0 1 240 150" strokeDasharray="3 5" />
      <path d="M140 120 A 28 28 0 0 0 112 148" strokeDasharray="3 5" />
      <line x1="70" y1="228" x2="330" y2="228" />
      <line x1="70" y1="222" x2="70" y2="234" />
      <line x1="330" y1="222" x2="330" y2="234" />
    </>
  ),
};

export function ProjectCover({ category, className = '' }) {
  return (
    <div className={`project-cover ${className}`} aria-hidden="true">
      <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" strokeWidth="1.2">
        {DRAWINGS[category] || DRAWINGS.plans}
      </svg>
      <span className="project-cover__note">Fotografias brevemente</span>
    </div>
  );
}

export default function ProjectCard({ project, style }) {
  const cover = project.cover?.url;
  const meta = [project.location, project.year].filter(Boolean).join(' · ');

  return (
    <article className="project-card reveal" style={style}>
      <Link to={`/portfolio/${project.slug}`} className="project-card__link">
        <div className="project-card__media">
          {cover ? <img src={cover} alt="" loading="lazy" /> : <ProjectCover category={project.category} />}
          <span className="badge badge--glass project-card__badge">{project.category_label}</span>
          {project.images_count > 1 && (
            <span className="project-card__count" aria-label={`${project.images_count} imagens`}>
              <Images size={14} aria-hidden="true" /> {project.images_count}
            </span>
          )}
        </div>
        <div className="project-card__body">
          <h3 className="project-card__title">
            {project.title}
            <ArrowUpRight className="project-card__arrow" aria-hidden="true" />
          </h3>
          {meta && (
            <span className="project-card__meta">
              <MapPin size={14} aria-hidden="true" /> {meta}
            </span>
          )}
          {project.summary && <p className="project-card__summary">{project.summary}</p>}
        </div>
      </Link>
    </article>
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className="project-card" aria-hidden="true">
      <div className="skeleton" style={{ aspectRatio: '4 / 3', borderRadius: 0 }} />
      <div className="project-card__body">
        <div className="skeleton" style={{ height: 26, width: '75%' }} />
        <div className="skeleton" style={{ height: 16, width: '45%' }} />
      </div>
    </div>
  );
}
