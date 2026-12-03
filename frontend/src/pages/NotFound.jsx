import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="notice-page section--dark blueprint">
      <div className="notice-page__inner">
        <span className="notice-page__code">404</span>
        <h1 className="h2">Página não encontrada</h1>
        <p className="lead">O endereço pode estar errado ou a página já não existe.</p>
        <div className="hero__actions">
          <Link to="/" className="btn btn--accent">
            Voltar ao início
          </Link>
          <Link to="/courses" className="btn btn--ghost-light">
            Ver cursos
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Páginas da área do aluno/instrutor/admin que chegam na próxima etapa */
export function ComingSoon({ title = 'Em construção' }) {
  return (
    <section className="notice-page">
      <div className="notice-page__inner">
        <span className="eyebrow">Brevemente</span>
        <h1 className="h2">{title}</h1>
        <p className="lead muted">Esta parte da plataforma ainda está a ser preparada.</p>
        <Link to="/courses" className="btn">
          Ver cursos
        </Link>
      </div>
    </section>
  );
}
