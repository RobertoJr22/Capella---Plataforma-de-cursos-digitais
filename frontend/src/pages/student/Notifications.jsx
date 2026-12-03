import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { EmptyState, PageLoading } from '../../components/ui';
import { internalPath, notifyNotificationsChanged } from '../../components/NotificationBell';
import { formatDateTime, timeAgo } from '../../utils/format';

/** Agrupa por dia: Hoje, Ontem, Últimos 7 dias, Anteriores (mantendo a ordem). */
function groupByDay(items) {
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const today = startOfDay(new Date());
  const DAY = 86400000;
  const labelFor = (iso) => {
    const t = startOfDay(new Date(iso));
    if (t >= today) return 'Hoje';
    if (t >= today - DAY) return 'Ontem';
    if (t >= today - 6 * DAY) return 'Últimos 7 dias';
    return 'Anteriores';
  };
  const groups = [];
  items.forEach((n) => {
    const label = labelFor(n.created_at);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.list.push(n);
    else groups.push({ label, list: [n] });
  });
  return groups;
}

export default function Notifications() {
  const navigate = useNavigate();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [unread, setUnread] = useState(null);
  const [error, setError] = useState('');

  const loadUnread = useCallback(() => {
    api
      .get('/notifications/unread-count')
      .then(({ data }) => setUnread(data.unread))
      .catch(() => {});
  }, []);

  const load = useCallback(() => {
    api
      .get('/notifications', { params: { page, unread: onlyUnread ? 1 : undefined } })
      .then(({ data }) => setResult(data))
      .catch((err) => setError(errorMessage(err)));
  }, [page, onlyUnread]);

  useEffect(() => {
    setResult(null);
    load();
    loadUnread();
  }, [load, loadUnread]);

  const open = async (n) => {
    if (!n.read_at) {
      await api.post(`/notifications/${n.id}/read`).catch(() => {});
      notifyNotificationsChanged();
    }
    const path = internalPath(n.data?.action_url);
    if (path) navigate(path);
    else load();
  };

  const readAll = async () => {
    await api.post('/notifications/read-all').catch(() => {});
    notifyNotificationsChanged();
    load();
    loadUnread();
  };

  const remove = async (n) => {
    await api.delete(`/notifications/${n.id}`).catch(() => {});
    notifyNotificationsChanged();
    setResult((r) => ({ ...r, data: r.data.filter((x) => x.id !== n.id) }));
    if (!n.read_at) loadUnread();
  };

  const items = result?.data || [];
  const groups = groupByDay(items);

  return (
    <section className="section app-page">
      <div className="container container--md stack-lg">
        <header className="notif-head">
          <span className="eyebrow">A minha conta</span>
          <h1 className="h2">Notificações</h1>
          {unread !== null && (
            <p className="muted">
              {unread === 0 ? 'Está tudo em dia.' : `Tem ${unread} ${unread === 1 ? 'notificação por ler' : 'notificações por ler'}.`}
            </p>
          )}
        </header>

        <div className="notif-toolbar">
          <div className="chips" role="group" aria-label="Filtrar">
            <button type="button" className="chip" aria-pressed={!onlyUnread} onClick={() => { setOnlyUnread(false); setPage(1); }}>
              Todas
            </button>
            <button type="button" className="chip" aria-pressed={onlyUnread} onClick={() => { setOnlyUnread(true); setPage(1); }}>
              Por ler{unread > 0 && <span className="chip__count">{unread}</span>}
            </button>
          </div>
          <button type="button" className="btn btn--outline btn--sm" onClick={readAll} disabled={!unread}>
            <CheckCheck size={16} aria-hidden="true" />
            <span className="only-wide">Marcar todas como lidas</span>
            <span className="only-narrow">Ler todas</span>
          </button>
        </div>

        {error && <div className="alert alert--danger">{error}</div>}
        {!result && !error && <PageLoading />}
        {result && items.length === 0 && (
          <EmptyState icon={Bell} title={onlyUnread ? 'Está tudo lido' : 'Ainda não tem notificações'} text="Avisamos aqui sobre encomendas, respostas às suas dúvidas e novidades dos cursos." />
        )}

        {groups.map(({ label, list }) => (
          <section key={label} className="notif-group" aria-label={label}>
            <h2 className="notif-group__title">{label}</h2>
            <ul className="list-card">
              {list.map((n) => (
                <li key={n.id} className={`notif-row ${n.read_at ? '' : 'notif-row--unread'}`}>
                  <button type="button" className="notif-row__main" onClick={() => open(n)}>
                    <strong>{n.data?.title}</strong>
                    <span>{n.data?.message}</span>
                    <small title={formatDateTime(n.created_at)}>{timeAgo(n.created_at)}</small>
                  </button>
                  <button type="button" className="icon-btn" onClick={() => remove(n)} aria-label="Apagar notificação">
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {result && result.last_page > 1 && (
          <nav className="pagination" aria-label="Paginação">
            <button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Anterior
            </button>
            <span>
              {result.current_page} / {result.last_page}
            </span>
            <button type="button" className="btn btn--outline btn--sm" disabled={page >= result.last_page} onClick={() => setPage(page + 1)}>
              Seguinte
            </button>
          </nav>
        )}
      </div>
    </section>
  );
}
