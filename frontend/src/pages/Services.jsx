import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { PageHeader, ServiceIcon } from '../components/ui';
import { PROCESS, SERVICES } from '../config/site';
import useReveal from '../hooks/useReveal';

export default function Services() {
  const ref = useReveal();

  return (
    <div ref={ref}>
      <PageHeader
        eyebrow="Serviços"
        title={
          <>
            Do esboço <span className="italic-accent">à obra</span>
          </>
        }
        lead="Projetos de arquitetura, plantas, interiores e formação — com o rigor de um atelier e a proximidade de uma equipa pequena."
        crumbs={[{ label: 'Serviços' }]}
      />

      <section className="section">
        <div className="container">
          {SERVICES.map((s, i) => (
            <article key={s.key} id={s.key} className="service-row reveal">
              <span className="service-row__index" aria-hidden="true">
                0{i + 1}
              </span>
              <div>
                <div className="service-card__icon">
                  <ServiceIcon name={s.icon} />
                </div>
                <h2>{s.title}</h2>
                <p className="lead">{s.summary}</p>
              </div>
              <ul className="check-list">
                {s.points.map((p) => (
                  <li key={p}>
                    <CheckCircle2 aria-hidden="true" /> {p}
                  </li>
                ))}
              </ul>
              <Link to={s.key === 'training' ? '/courses' : `/contact?subject=${s.key}`} className="btn btn--outline">
                {s.key === 'training' ? 'Ver cursos' : 'Pedir orçamento'} <ArrowRight className="icon-shift" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow reveal">Como trabalhamos</span>
            <h2 className="h2 reveal">Quatro fases, uma só equipa</h2>
          </div>
          <ol className="process">
            {PROCESS.map((p, i) => (
              <li key={p.title} className="process__step reveal" style={{ '--delay': `${i * 0.1}s` }}>
                <h3 className="h3">{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="cta reveal">
            <div className="stack">
              <span className="eyebrow">Orçamento sem compromisso</span>
              <h2 className="h2">Vamos falar do seu projeto?</h2>
            </div>
            <div className="cta__actions">
              <Link to="/contact" className="btn">
                Fale connosco <ArrowRight className="icon-shift" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
