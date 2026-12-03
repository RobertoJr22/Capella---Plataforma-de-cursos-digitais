import { Link } from 'react-router-dom';
import { ArrowRight, Compass, HeartHandshake, Ruler } from 'lucide-react';
import { PageHeader } from '../components/ui';
import { SITE } from '../config/site';
import useReveal from '../hooks/useReveal';

const VALUES = [
  { icon: Ruler, title: 'Rigor', text: 'Desenhamos com cuidado para que a obra não tenha surpresas nem custos que não estavam previstos.' },
  { icon: Compass, title: 'Identidade', text: 'Cada projeto tem em conta o terreno, o clima de Luanda e a família ou empresa que vai usar o espaço.' },
  { icon: HeartHandshake, title: 'Partilha', text: 'Nos cursos ensinamos o mesmo que fazemos todos os dias no atelier.' },
];

export default function About() {
  const ref = useReveal();

  return (
    <div ref={ref}>
      <PageHeader
        eyebrow="Sobre nós"
        title={
          <>
            Quem <span className="italic-accent">somos</span>
          </>
        }
        lead={`A ${SITE.name} começou por dar cursos de desenho e projeto. Com o tempo passou a ser também um atelier de arquitetura.`}
        crumbs={[{ label: 'Sobre' }]}
      />

      <section className="section">
        <div className="container about">
          <div className="about__copy">
            <span className="eyebrow reveal">A nossa história</span>
            <h2 className="h2 reveal">Começámos a dar aulas</h2>
            <p className="lead reveal">
              Durante anos, a {SITE.name} deu cursos presenciais de desenho e projeto. Foi daí que nasceu o atelier, que
              hoje faz projetos de arquitetura, plantas e interiores para particulares e empresas.
            </p>
            <p className="reveal">
              Agora os cursos também estão online. Pode fazê-los de Luanda ou de outra cidade, ao seu ritmo, e tirar
              dúvidas com os nossos arquitetos.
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
              <span className="eyebrow">Contacto</span>
              <h2 className="h2">Precisa de um projeto ou quer fazer um curso?</h2>
              <p className="lead">Fale connosco ou veja os cursos que temos disponíveis.</p>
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
