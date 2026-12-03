import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  MessageCircleQuestion,
  MonitorPlay,
  TrendingUp,
} from 'lucide-react';
import api from '../api/client';
import { LogoMark } from '../components/Logo';
import CourseCard, { CourseCardSkeleton } from '../components/CourseCard';
import ProjectCard, { ProjectCardSkeleton } from '../components/ProjectCard';
import { ServiceIcon } from '../components/ui';
import { PROCESS, SERVICES, SITE } from '../config/site';
import useReveal from '../hooks/useReveal';

function Hero() {
  return (
    <section className="hero section--dark blueprint">
      <div className="container hero__inner">
        <div className="hero__copy">
          <span className="eyebrow reveal">Atelier de arquitetura · Escola de projeto</span>
          <h1 className="display reveal" style={{ '--delay': '0.08s' }}>
            Projetos de arquitetura <br />
            e <span className="italic-accent">cursos</span> de desenho.
          </h1>
          <p className="lead reveal" style={{ '--delay': '0.16s' }}>
            Na {SITE.name} fazemos projetos e plantas para casas e empresas. Também damos cursos para estudantes e
            profissionais que querem aprender a desenhar e a projetar.
          </p>
          <div className="hero__actions reveal" style={{ '--delay': '0.24s' }}>
            <Link to="/courses" className="btn btn--accent">
              Explorar cursos <ArrowRight className="icon-shift" />
            </Link>
            <Link to="/contact?subject=architecture_project" className="btn btn--ghost-light">
              Pedir orçamento
            </Link>
          </div>
        </div>

        <div className="hero__art reveal" style={{ '--delay': '0.2s' }} aria-hidden="true">
          <div className="hero__orbit hero__orbit--1" />
          <div className="hero__orbit hero__orbit--2" />
          <div className="hero__mark">
            <LogoMark variant="light" size={360} />
          </div>
          <span className="hero__tag hero__tag--1">Projetos</span>
          <span className="hero__tag hero__tag--2">Plantas</span>
          <span className="hero__tag hero__tag--3">Formação</span>
        </div>
      </div>

      <div className="container">
        <ul className="hero__pillars">
          {['Projetos residenciais e comerciais', 'Plantas prontas para licenciamento', 'Cursos presenciais e online'].map(
            (text, i) => (
              <li key={text} className="reveal" style={{ '--delay': `${0.1 * i}s` }}>
                <CheckCircle2 aria-hidden="true" /> {text}
              </li>
            )
          )}
        </ul>
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="section" id="sobre">
      <div className="container about">
        <div className="about__media reveal" aria-hidden="true">
          <div className="about__frame">
            <svg viewBox="0 0 400 480" fill="none" stroke="currentColor" strokeWidth="1">
              <rect x="40" y="40" width="320" height="400" />
              <line x1="40" y1="200" x2="240" y2="200" />
              <line x1="240" y1="40" x2="240" y2="320" />
              <line x1="240" y1="320" x2="360" y2="320" />
              <path d="M240 200 A 60 60 0 0 1 300 260" strokeDasharray="3 5" />
              <path d="M140 200 A 50 50 0 0 0 90 250" strokeDasharray="3 5" />
              <rect x="70" y="70" width="140" height="100" strokeDasharray="2 6" />
              <line x1="20" y1="460" x2="380" y2="460" />
              <line x1="40" y1="452" x2="40" y2="468" />
              <line x1="360" y1="452" x2="360" y2="468" />
            </svg>
            <span className="about__scale">Esc. 1:100</span>
          </div>
        </div>
        <div className="about__copy">
          <span className="eyebrow reveal">O atelier</span>
          <h2 className="h2 reveal">
            Um atelier que também <span className="italic-accent">dá aulas</span>.
          </h2>
          <p className="lead reveal">
            Somos uma equipa de arquitetos e começámos a dar formação em sala. Hoje fazemos projetos, plantas e
            interiores para os nossos clientes e temos esta plataforma, onde pode fazer os nossos cursos quando
            lhe der jeito.
          </p>
          <div className="about__stats reveal">
            <div>
              <strong>Projeto e obra</strong>
              <span>acompanhamos as duas fases</span>
            </div>
            <div>
              <strong>Cursos</strong>
              <span>em sala e online</span>
            </div>
          </div>
          <Link to="/about" className="link-arrow reveal">
            Conhecer o atelier <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section className="section section--alt" id="servicos">
      <div className="container">
        <div className="section-header section-header--split">
          <div className="stack">
            <span className="eyebrow reveal">Serviços</span>
            <h2 className="h2 reveal">O que fazemos</h2>
          </div>
          <p className="lead reveal">
            Pode pedir-nos só as plantas ou o projeto completo. Em qualquer caso, fala sempre com o arquiteto que está a desenhar.
          </p>
        </div>

        <div className="grid grid--4">
          {SERVICES.map((s, i) => (
            <article key={s.key} className="service-card reveal" style={{ '--delay': `${i * 0.08}s` }}>
              <span className="service-card__index" aria-hidden="true">0{i + 1}</span>
              <div className="service-card__icon">
                <ServiceIcon name={s.icon} />
              </div>
              <h3 className="h3">{s.title}</h3>
              <p>{s.summary}</p>
              <Link
                to={s.key === 'training' ? '/courses' : `/contact?subject=${s.key}`}
                className="link-arrow"
              >
                {s.key === 'training' ? 'Ver cursos' : 'Pedir orçamento'} <ArrowRight />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function RecentWork() {
  const [projects, setProjects] = useState(null);

  useEffect(() => {
    api
      .get('/portfolio', { params: { limit: 3 } })
      .then(({ data }) => setProjects(data.data))
      .catch(() => setProjects([]));
  }, []);

  if (projects && projects.length === 0) return null;

  return (
    <section className="section section--white home-portfolio">
      <div className="container">
        <div className="section-header section-header--split">
          <div className="stack">
            <span className="eyebrow reveal">Portfólio</span>
            <h2 className="h2 reveal">Alguns dos nossos trabalhos</h2>
          </div>
          <div className="featured__more reveal">
            <Link to="/portfolio" className="btn btn--outline">
              Ver todos os trabalhos <ArrowRight className="icon-shift" />
            </Link>
          </div>
        </div>
        <div className="grid grid--3">
          {projects
            ? projects.map((p, i) => <ProjectCard key={p.id} project={p} style={{ '--delay': `${i * 0.08}s` }} />)
            : [0, 1, 2].map((i) => <ProjectCardSkeleton key={i} />)}
        </div>
      </div>
    </section>
  );
}

function Process() {
  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <span className="eyebrow reveal">Como trabalhamos</span>
          <h2 className="h2 reveal">Como funciona um projeto</h2>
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
  );
}

function FeaturedCourses() {
  const [courses, setCourses] = useState(null);

  useEffect(() => {
    api
      .get('/courses', { params: { per_page: 3 } })
      .then(({ data }) => setCourses(data.data))
      .catch(() => setCourses([]));
  }, []);

  if (courses && courses.length === 0) return null;

  return (
    <section className="section section--white">
      <div className="container">
        <div className="section-header section-header--split">
          <div className="stack">
            <span className="eyebrow reveal">Formação</span>
            <h2 className="h2 reveal">Cursos em destaque</h2>
          </div>
          <div className="featured__more reveal">
            <Link to="/courses" className="btn btn--outline">
              Ver todos os cursos <ArrowRight className="icon-shift" />
            </Link>
          </div>
        </div>
        <div className="grid grid--3">
          {courses
            ? courses.map((c, i) => <CourseCard key={c.id} course={c} style={{ '--delay': `${i * 0.08}s` }} />)
            : [0, 1, 2].map((i) => <CourseCardSkeleton key={i} />)}
        </div>
      </div>
    </section>
  );
}

const PLATFORM_FEATURES = [
  { icon: MonitorPlay, title: 'Aulas em vídeo', text: 'Veja as aulas no computador ou no telemóvel, à hora que preferir.' },
  { icon: FileText, title: 'Materiais de apoio', text: 'Cada aula pode trazer plantas, exercícios e outros ficheiros.' },
  { icon: MessageCircleQuestion, title: 'Dúvidas com os professores', text: 'Deixe a sua pergunta na aula e um dos arquitetos responde.' },
  { icon: TrendingUp, title: 'Progresso guardado', text: 'Quando voltar, continua na aula onde parou.' },
];

function Platform() {
  return (
    <section className="section section--dark blueprint">
      <div className="container platform">
        <div className="platform__copy">
          <span className="eyebrow reveal">A plataforma</span>
          <h2 className="h2 reveal">
            Os nossos cursos, <span className="italic-accent">agora online</span>
          </h2>
          <p className="lead reveal">
            Os cursos que damos em sala estão também aqui. A conta é gratuita e há cursos gratuitos para começar.
          </p>
          <div className="hero__actions reveal">
            <Link to="/register" className="btn btn--accent">
              Criar conta gratuita <ArrowRight className="icon-shift" />
            </Link>
          </div>
        </div>
        <div className="platform__features">
          {PLATFORM_FEATURES.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="feature reveal" style={{ '--delay': `${i * 0.08}s` }}>
              <Icon aria-hidden="true" />
              <div>
                <h3 className="h3">{title}</h3>
                <p className="muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContactCta() {
  return (
    <section className="section section--tight">
      <div className="container">
        <div className="cta reveal">
          <div className="stack">
            <span className="eyebrow">Fale connosco</span>
            <h2 className="h2">Tem um projeto em mente?</h2>
            <p className="lead">Conte-nos o que precisa. Respondemos com um orçamento, sem compromisso.</p>
          </div>
          <div className="cta__actions">
            <Link to="/contact" className="btn">
              Fale connosco <ArrowRight className="icon-shift" />
            </Link>
            <a href={`tel:${SITE.contacts.phone.replace(/\s/g, '')}`} className="btn btn--outline">
              {SITE.contacts.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const ref = useReveal();

  return (
    <div ref={ref}>
      <Hero />
      <About />
      <Services />
      <RecentWork />
      <Process />
      <FeaturedCourses />
      <Platform />
      <ContactCta />
    </div>
  );
}
