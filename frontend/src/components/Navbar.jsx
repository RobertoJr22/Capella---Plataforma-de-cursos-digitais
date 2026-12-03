import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BookOpen, ChevronDown, LayoutDashboard, LogOut, Menu, Receipt, UserRound, X } from 'lucide-react';
import Logo from './Logo';
import NotificationBell from './NotificationBell';
import { homePathFor, useAuth } from '../context/AuthContext';
import { firstName } from '../utils/format';

const LINKS = [
  { to: '/', label: 'Início', end: true },
  { to: '/services', label: 'Serviços' },
  { to: '/portfolio', label: 'Portfólio' },
  { to: '/courses', label: 'Cursos' },
  { to: '/about', label: 'Sobre' },
  { to: '/contact', label: 'Contacto' },
];

const ROLE_LABEL = { admin: 'Administrador', instructor: 'Instrutor', student: 'Estudante' };

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="user-menu" ref={ref}>
      <button
        type="button"
        className="user-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="avatar">{initials}</span>
        <span className="user-menu__name">{firstName(user.name)}</span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="user-menu__panel" role="menu">
          <div className="user-menu__head">
            <strong>{user.name}</strong>
            <span>{ROLE_LABEL[user.role]}</span>
          </div>
          <Link role="menuitem" to={homePathFor(user)} onClick={() => setOpen(false)}>
            <LayoutDashboard size={17} /> {user.role === 'student' ? 'Os meus cursos' : 'Painel'}
          </Link>
          {user.role === 'student' && (
            <Link role="menuitem" to="/orders" onClick={() => setOpen(false)}>
              <Receipt size={17} /> As minhas encomendas
            </Link>
          )}
          <Link role="menuitem" to="/notifications" onClick={() => setOpen(false)}>
            <Bell size={17} /> Notificações
          </Link>
          <Link role="menuitem" to="/profile" onClick={() => setOpen(false)}>
            <UserRound size={17} /> O meu perfil
          </Link>
          <button role="menuitem" type="button" onClick={onLogout}>
            <LogOut size={17} /> Sair
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Fecha o menu móvel ao mudar de página
  useEffect(() => setOpen(false), [location.pathname]);

  // Bloqueia o scroll do fundo com o menu móvel aberto
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    // primeiro sair da página atual: assim o próximo login não herda o ?next= desta conta
    navigate('/', { replace: true });
    await logout();
  };

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''} ${open ? 'navbar--open' : ''}`}>
      <div className="container navbar__inner">
        <Logo variant="light" />

        <nav className="navbar__links" aria-label="Principal">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className="navbar__link">
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar__actions">
          {user ? (
            <UserMenu user={user} onLogout={handleLogout} />
          ) : (
            <>
              <Link to="/login" className="navbar__login">
                Entrar
              </Link>
              <Link to="/register" className="btn btn--accent btn--sm">
                Criar conta
              </Link>
            </>
          )}
        </div>

        {user && !location.pathname.startsWith(homePathFor(user)) && (
          <Link
            to={homePathFor(user)}
            className={`navbar__panel ${user.role === 'student' ? 'navbar__panel--student' : ''}`}
            aria-label={user.role === 'student' ? 'Os meus cursos' : 'Ir para o painel'}
          >
            {user.role === 'student' ? <BookOpen size={17} aria-hidden="true" /> : <LayoutDashboard size={17} aria-hidden="true" />}
            <span>{user.role === 'student' ? 'Os meus cursos' : 'Painel'}</span>
          </Link>
        )}
        {user && <NotificationBell />}

        <button
          type="button"
          className="navbar__toggle"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      <div id="mobile-menu" className="mobile-menu" hidden={!open}>
        <nav className="mobile-menu__links" aria-label="Menu móvel">
          {LINKS.map((l, i) => (
            <NavLink key={l.to} to={l.to} end={l.end} style={{ '--i': i }}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="mobile-menu__actions">
          {user ? (
            <>
              <Link to={homePathFor(user)} className="btn btn--accent btn--block">
                {user.role === 'student' ? 'Os meus cursos' : 'Painel'}
              </Link>
              {user.role === 'student' && (
                <Link to="/orders" className="btn btn--ghost-light btn--block">
                  As minhas encomendas
                </Link>
              )}
              <Link to="/profile" className="btn btn--ghost-light btn--block">
                O meu perfil
              </Link>
              <button type="button" className="btn btn--ghost-light btn--block" onClick={handleLogout}>
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/register" className="btn btn--accent btn--block">
                Criar conta
              </Link>
              <Link to="/login" className="btn btn--ghost-light btn--block">
                Entrar
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
