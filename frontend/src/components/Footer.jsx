import { Link } from 'react-router-dom';
import { AtSign, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import Logo from './Logo';
import { SERVICES, SITE } from '../config/site';

export default function Footer() {
  const { contacts } = SITE;
  const socials = SITE.social.filter((s) => s.url);

  return (
    <footer className="footer section--dark">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__brand">
            <Logo variant="light" />
            <p className="muted">{SITE.description}</p>
            {socials.length > 0 && (
              <div className="footer__social">
                {socials.map((s) => (
                  <a key={s.name} href={s.url} target="_blank" rel="noreferrer" aria-label={`${s.name} da ${SITE.name}`}>
                    <AtSign size={16} aria-hidden="true" /> {s.name}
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
              <li><Link to="/portfolio">Portfólio</Link></li>
              <li><Link to="/courses">Catálogo de cursos</Link></li>
              <li><Link to="/register">Criar conta</Link></li>
              <li><Link to="/login">Entrar</Link></li>
              <li><Link to="/about">Sobre o atelier</Link></li>
              <li><Link to="/help">Ajuda</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer__title">Contactos</h3>
            <ul className="footer__list footer__contacts">
              {contacts.phones.map((p) => (
                <li key={p}><Phone size={16} /> <a href={`tel:${p.replace(/\s/g, '')}`}>{p}</a></li>
              ))}
              <li><MessageCircle size={16} /> <a href={`https://wa.me/${contacts.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp {contacts.whatsappDisplay}</a></li>
              <li><Mail size={16} /> <a href={`mailto:${contacts.email}`}>{contacts.email}</a></li>
              <li><MapPin size={16} /> {contacts.address}</li>
              <li><Clock size={16} /> {contacts.hours}</li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} {SITE.name}. Todos os direitos reservados.</span>
          <nav className="footer__legal" aria-label="Informação legal">
            <Link to="/help">Ajuda</Link>
            <Link to="/terms#termos">Termos de utilização</Link>
            <Link to="/terms#privacidade">Privacidade</Link>
            <Link to="/contact">Fale connosco</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
