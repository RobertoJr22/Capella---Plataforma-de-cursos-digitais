import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import Logo from './Logo';
import { SERVICES, SITE } from '../config/site';

export default function Footer() {
  const { contacts } = SITE;
  const socials = Object.entries(SITE.social).filter(([, url]) => url);

  return (
    <footer className="footer section--dark">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__brand">
            <Logo variant="light" />
            <p className="muted">{SITE.description}</p>
            {socials.length > 0 && (
              <div className="footer__social">
                {socials.map(([name, url]) => (
                  <a key={name} href={url} target="_blank" rel="noreferrer">
                    {name}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="footer__title">Serviços</h3>
            <ul className="footer__list">
              {SERVICES.map((s) => (
                <li key={s.key}>
                  <Link to={`/services#${s.key}`}>{s.title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="footer__title">Plataforma</h3>
            <ul className="footer__list">
              <li><Link to="/courses">Catálogo de cursos</Link></li>
              <li><Link to="/register">Criar conta</Link></li>
              <li><Link to="/login">Entrar</Link></li>
              <li><Link to="/about">Sobre o atelier</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer__title">Contactos</h3>
            <ul className="footer__list footer__contacts">
              <li><Phone size={16} /> <a href={`tel:${contacts.phone.replace(/\s/g, '')}`}>{contacts.phone}</a></li>
              <li><Mail size={16} /> <a href={`mailto:${contacts.email}`}>{contacts.email}</a></li>
              <li><MapPin size={16} /> {contacts.address}</li>
              <li><Clock size={16} /> {contacts.hours}</li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} {SITE.name}. Todos os direitos reservados.</span>
          <Link to="/contact" className="link-arrow">Fale connosco</Link>
        </div>
      </div>
    </footer>
  );
}
