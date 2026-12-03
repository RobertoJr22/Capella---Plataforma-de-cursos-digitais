import { Link } from 'react-router-dom';
import { ArrowRight, PlayCircle, UserRound } from 'lucide-react';
import { formatKz, isFree, plural } from '../utils/format';

/** Capa gerada (quando o curso não tem imagem): grelha técnica + inicial em itálico */
export function CourseCover({ title, className = '' }) {
  return (
    <div className={`course-cover ${className}`} aria-hidden="true">
      <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth="0.8">
        <rect x="70" y="60" width="160" height="120" />
        <rect x="230" y="100" width="100" height="80" />
        <line x1="70" y1="120" x2="230" y2="120" />
        <line x1="150" y1="60" x2="150" y2="120" />
        <path d="M230 100 A 40 40 0 0 1 270 140" />
        <line x1="40" y1="200" x2="360" y2="200" strokeDasharray="4 6" />
      </svg>
      <span className="course-cover__letter">{(title || 'C').trim().charAt(0)}</span>
    </div>
  );
}

export default function CourseCard({ course, style }) {
  const free = isFree(course);
  const lessons = course.lessons_count ?? course.lessons?.length ?? 0;

  return (
    <article className="course-card reveal" style={style}>
      <Link to={`/courses/${course.slug}`} className="course-card__media" aria-label={course.title}>
        {course.thumbnail_url ? (
          <img src={course.thumbnail_url} alt="" loading="lazy" />
        ) : (
          <CourseCover title={course.title} />
        )}
        <div className="course-card__badges">
          {free && <span className="badge badge--glass">Gratuito</span>}
        </div>
      </Link>
      <div className="course-card__body">
        <h3 className="course-card__title">
          <Link to={`/courses/${course.slug}`}>{course.title}</Link>
        </h3>
        <div className="course-card__meta">
          {course.instructor?.name && (
            <span>
              <UserRound aria-hidden="true" /> {course.instructor.name}
            </span>
          )}
          <span>
            <PlayCircle aria-hidden="true" /> {plural(lessons, 'aula', 'aulas')}
          </span>
        </div>
        <div className="course-card__footer">
          <span className={`price ${free ? 'price--free' : ''}`}>{free ? 'Gratuito' : formatKz(course.price)}</span>
          <Link to={`/courses/${course.slug}`} className="link-arrow" aria-label={`Ver curso ${course.title}`}>
            Ver curso <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="course-card" aria-hidden="true">
      <div className="skeleton" style={{ aspectRatio: '16 / 10', borderRadius: 0 }} />
      <div className="course-card__body">
        <div className="skeleton" style={{ height: 26, width: '80%' }} />
        <div className="skeleton" style={{ height: 16, width: '50%' }} />
        <div className="skeleton" style={{ height: 20, width: '35%', marginTop: 24 }} />
      </div>
    </div>
  );
}
