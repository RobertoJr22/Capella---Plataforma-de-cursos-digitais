import { Link } from 'react-router-dom';
import { ArrowRight, Compass, HeartHandshake, Ruler } from 'lucide-react';
import { PageHeader } from '../components/ui';
import { SITE } from '../config/site';
import useReveal from '../hooks/useReveal';

const VALUES = [
  { icon: Ruler, title: 'Rigor', text: 'Cada linha tem uma razão. Desenhamos com precisão para que a obra corra sem surpresas.' },
  { icon: Compass, title: 'Identidade', text: 'Projetos pensados para o lugar, o clima e as pessoas que os vão viver.' },
  { icon: HeartHandshake, title: 'Partilha', text: 'Ensinamos o que fazemos todos os dias no atelier — sem segredos.' },
];

export default function About() {
  const ref = useReveal();

  return (
    <div ref={ref}>
      <PageHeader
        eyebrow="Sobre nós"
        title={
          <>
            Um atelier que <span className="italic-accent">ensina</span>
          </>
        }
        lead={`A ${SITE.name} nasceu da vontade de formar novos profissionais e cresceu para um atelier completo de arquitetura.`}
        crumbs={[{ label: 'Sobre' }]}
      />

      <section className="section">
        <div className="container about">
          <div className="about__copy">
            <span className="eyebrow reveal">A nossa história</span>
            <h2 className="h2 reveal">Começámos em sala de aula.</h2>
            <p className="lead reveal">
              Durante anos, a {SITE.name} formou alunos em cursos presenciais de desenho e projeto. Com essa experiência
              nasceu o atelier: projetos de arquitetura, plantas e interiores para clientes particulares e empresas.
            </p>
            <p className="reveal">
              Hoje levamos os cursos para o online, para que qualquer pessoa — em Luanda ou fora dela — possa aprender
              connosco, ao seu ritmo, com o acompanhamento dos nossos arquitetos.
            </p>
          </div>
          <div className="grid">
            {VALUES.map(({ icon: Icon, title, text }, i) => (
              <div key={title} className="contact-item reveal" style={{ '--delay': `${i * 0.08}s` }}>
                <span className="contact-item__icon">
                  <Icon aria-hidden="true" />
                </span>
                <div>
                  <strong>{title}</strong>
                  <p className="muted">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="cta reveal">
            <div className="stack">
              <span className="eyebrow">Trabalhe connosco</span>
              <h2 className="h2">Projeto ou formação?</h2>
              <p className="lead">Escolha o seu caminho — estamos aqui para ajudar.</p>
            </div>
            <div className="cta__actions">
              <Link to="/contact" className="btn">
                Fale connosco <ArrowRight className="icon-shift" />
              </Link>
              <Link to="/courses" className="btn btn--outline">
                Ver cursos
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
