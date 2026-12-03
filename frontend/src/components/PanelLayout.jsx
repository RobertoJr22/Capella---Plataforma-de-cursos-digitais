import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  Inbox,
  LayoutDashboard,
  MessageCircleQuestion,
  Receipt,
  Users,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

/** Base dos caminhos do painel para o perfil atual */
export const panelBase = (user) => (user?.role === 'admin' ? '/admin' : '/instructor');

export default function PanelLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const [counts, setCounts] = useState({});
  const navRef = useRef(null);
  const admin = user.role === 'admin';

  // no telemóvel o menu desliza na horizontal: mostra sempre o separador ativo
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector('.active');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    const a = active.getBoundingClientRect();
    const n = nav.getBoundingClientRect();
    nav.scrollLeft += a.left - n.left - (n.width - a.width) / 2;
  }, [location.pathname]);

  // pequenos contadores no menu (pendentes)
  useEffect(() => {
    if (admin) {
      api
        .get('/admin/stats')
        .then(({ data }) =>
          setCounts({
            orders: data.orders?.under_review || 0,
            courses: data.courses?.in_review || 0,
            questions: data.unanswered_questions || 0,
            contacts: data.new_contact_messages || 0,
          })
        )
        .catch(() => {});
    } else {
      api
        .get('/manage/questions', { params: { unanswered: 1 } })
        .then(({ data }) => setCounts({ questions: data.total || 0 }))
        .catch(() => {});
    }
  }, [admin, location.pathname]);

  const links = admin
    ? [
        { to: '/admin', label: 'Resumo', icon: LayoutDashboard, end: true },
        { to: '/admin/orders', label: 'Encomendas', icon: Receipt, count: counts.orders },
        { to: '/admin/courses', label: 'Cursos', icon: BookOpen, count: counts.courses },
        { to: '/admin/questions', label: 'Dúvidas', icon: MessageCircleQuestion, count: counts.questions },
        { to: '/admin/portfolio', label: 'Portfólio', icon: Building2 },
        { to: '/admin/users', label: 'Utilizadores', icon: Users },
        { to: '/admin/contacts', label: 'Mensagens', icon: Inbox, count: counts.contacts },
      ]
    : [
        { to: '/instructor', label: 'Os meus cursos', icon: BookOpen, end: true },
        { to: '/instructor/questions', label: 'Dúvidas', icon: MessageCircleQuestion, count: counts.questions },
      ];

  return (
    <div className="panel-shell">
      <aside className="panel-nav" aria-label="Menu do painel">
        <span className="panel-nav__title">{admin ? 'Administração' : 'Painel do instrutor'}</span>
        <nav ref={navRef}>
          {links.map(({ to, label, icon: Icon, end, count }) => (
            <NavLink key={to} to={to} end={end} className="panel-nav__link">
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
              {count > 0 && <span className="panel-nav__count">{count}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="panel-main">
        <Outlet />
      </div>
    </div>
  );
}

/** Cabeçalho das páginas do painel */
export function PanelHeader({ eyebrow, title, children }) {
  return (
    <div className="panel-head">
      <div className="stack">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1 className="h2">{title}</h1>
      </div>
      {children && <div className="toolbar">{children}</div>}
    </div>
  );
}

export const COURSE_STATUS = {
  draft: { label: 'Rascunho', tone: 'neutral' },
  in_review: { label: 'Em revisão', tone: 'warning' },
  published: { label: 'Publicado', tone: 'success' },
};

export function CourseStatus({ status }) {
  const s = COURSE_STATUS[status] || { label: status, tone: 'neutral' };
  return <span className={`status status--${s.tone}`}>{s.label}</span>;
}

export function Pager({ result, page, onPage }) {
  if (!result || result.last_page <= 1) return null;
  return (
    <nav className="pagination" aria-label="Paginação">
      <button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Anterior
      </button>
      <span>
        {result.current_page} / {result.last_page}
      </span>
      <button type="button" className="btn btn--outline btn--sm" disabled={page >= result.last_page} onClick={() => onPage(page + 1)}>
        Seguinte
      </button>
    </nav>
  );
}
