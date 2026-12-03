import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Building2, GraduationCap, Inbox, PencilRuler, Sofa, X } from 'lucide-react';

/* Ícones dos serviços (config/site.js → icon) */
const SERVICE_ICONS = { building: Building2, ruler: PencilRuler, sofa: Sofa, graduation: GraduationCap };

export function ServiceIcon({ name }) {
  const Icon = SERVICE_ICONS[name] || BookOpen;
  return <Icon aria-hidden="true" />;
}

/* Cabeçalho escuro das páginas internas */
export function PageHeader({ eyebrow, title, lead, crumbs = [], children }) {
  return (
    <section className="page-header section--dark blueprint">
      <div className="container page-header__inner">
        {crumbs.length > 0 && (
          <nav className="breadcrumb" aria-label="Caminho">
            <Link to="/">Início</Link>
            {crumbs.map((c) => (
              <span key={c.label}>
                <span aria-hidden="true">/</span>{' '}
                {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1 className="display">{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="empty-state">
      <Icon aria-hidden="true" />
      <h3 className="h3">{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function PageLoading() {
  return (
    <div className="page-loading" role="status">
      <span className="spinner" />
      <span className="sr-only">A carregar…</span>
    </div>
  );
}

export function Modal({ title, onClose, children, variant = 'dark' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="modal" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal__dialog modal__dialog--${variant}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal__head">
          <strong>{title}</strong>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Fechar" autoFocus>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* Campo de formulário com rótulo e erro */
export function Field({ label, error, hint, id, children }) {
  return (
    <div className="field">
      {label && <label htmlFor={id}>{label}</label>}
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && (
        <span className="error" id={`${id}-error`} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
