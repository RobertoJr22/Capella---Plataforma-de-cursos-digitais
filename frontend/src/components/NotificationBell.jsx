import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../api/client';
import { timeAgo } from '../utils/format';

/** Avisa o sininho para recarregar (ex.: depois de marcar como lidas na página de notificações) */
export const notifyNotificationsChanged = () => window.dispatchEvent(new Event('notifications:changed'));

/** Converte o action_url do backend num caminho interno do site */
export function internalPath(url) {
  if (!url) return null;
  try {
    const u = new URL(url, window.location.origin);
    return u.pathname + u.search + u.hash;
  } catch {
    return null;
  }
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState(null);
  const ref = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const refreshCount = useCallback(() => {
    api
      .get('/notifications/unread-count')
      .then(({ data }) => setUnread(data.unread))
      .catch(() => {});
  }, []);

  // contador: ao abrir o site, ao mudar de página, a cada minuto e quando o separador volta a ficar visível
  useEffect(() => {
    refreshCount();
  }, [refreshCount, location.pathname]);

  useEffect(() => {
    const id = setInterval(refreshCount, 60000);
    const onVisible = () => document.visibilityState === 'visible' && refreshCount();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('notifications:changed', refreshCount);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('notifications:changed', refreshCount);
    };
  }, [refreshCount]);

  useEffect(() => setOpen(false), [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return undefined;
    setItems(null);
    api
      .get('/notifications', { params: { per_page: 8 } })
      .then(({ data }) => setItems(data.data))
      .catch(() => setItems([]));

    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const openItem = async (n) => {
    if (!n.read_at) {
      api.post(`/notifications/${n.id}/read`).then(refreshCount).catch(() => {});
    }
    setOpen(false);
    const path = internalPath(n.data?.action_url);
    if (path) navigate(path);
  };

  const readAll = async () => {
    await api.post('/notifications/read-all').catch(() => {});
    setItems((list) => list?.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() })));
    setUnread(0);
  };

  return (
    <div className="bell" ref={ref}>
      <button
        type="button"
        className="bell__trigger"
        aria-label={unread ? `Notificações (${unread} por ler)` : 'Notificações'}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={20} />
        {unread > 0 && <span className="bell__count">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <div className="bell__panel">
          <div className="bell__head">
            <strong>Notificações</strong>
            {unread > 0 && (
              <button type="button" onClick={readAll}>
                <CheckCheck size={16} /> Marcar todas como lidas
              </button>
            )}
          </div>
          <div className="bell__list">
            {!items && <div className="bell__empty">A carregar…</div>}
            {items && items.length === 0 && <div className="bell__empty">Ainda não tem notificações.</div>}
            {items?.map((n) => (
              <button
                type="button"
                key={n.id}
                className={`notif ${n.read_at ? '' : 'notif--unread'}`}
                onClick={() => openItem(n)}
              >
                <strong>{n.data?.title}</strong>
                <span>{n.data?.message}</span>
                <small>{timeAgo(n.created_at)}</small>
              </button>
            ))}
          </div>
          <Link to="/notifications" className="bell__all">
            Ver todas
          </Link>
        </div>
      )}
    </div>
  );
}
