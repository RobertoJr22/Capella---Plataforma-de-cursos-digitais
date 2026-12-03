import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { EmptyState, PageLoading } from '../../components/ui';
import { internalPath, notifyNotificationsChanged } from '../../components/NotificationBell';
import { formatDateTime, timeAgo } from '../../utils/format';

export default function Notifications() {
  const navigate = useNavigate();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .get('/notifications', { params: { page, unread: onlyUnread ? 1 : undefined } })
      .then(({ data }) => setResult(data))
      .catch((err) => setError(errorMessage(err)));
  }, [page, onlyUnread]);

  useEffect(() => {
    setResult(null);
    load();
  }, [load]);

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
  };

  const remove = async (n) => {
    await api.delete(`/notifications/${n.id}`).catch(() => {});
    notifyNotificationsChanged();
    setResult((r) => ({ ...r, data: r.data.filter((x) => x.id !== n.id) }));
  };

  const items = result?.data || [];

  return (
    <section className="section app-page">
      <div className="container container--md stack-lg">
        <div className="section-header section-header--split" style={{ marginBottom: 0 }}>
          <div className="stack">
            <span className="eyebrow">A minha conta</span>
            <h1 className="h2">Notificações</h1>
          </div>
          <div className="toolbar">
            <div className="chips" role="group" aria-label="Filtrar">
              <button type="button" className="chip" aria-pressed={!onlyUnread} onClick={() => { setOnlyUnread(false); setPage(1); }}>
                Todas
              </button>
              <button type="button" className="chip" aria-pressed={onlyUnread} onClick={() => { setOnlyUnread(true); setPage(1); }}>
                Por ler
              </button>
            </div>
            <button type="button" className="btn btn--outline btn--sm" onClick={readAll}>
              <CheckCheck size={16} /> Marcar todas como lidas
            </button>
          </div>
        </div>

        {error && <div className="alert alert--danger">{error}</div>}
        {!result && !error && <PageLoading />}
        {result && items.length === 0 && (
          <EmptyState icon={Bell} title={onlyUnread ? 'Está tudo lido' : 'Ainda não tem notificações'} text="Avisamos aqui sobre encomendas, respostas às suas dúvidas e novidades dos cursos." />
        )}

        {items.length > 0 && (
          <ul className="list-card">
            {items.map((n) => (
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
        )}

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
