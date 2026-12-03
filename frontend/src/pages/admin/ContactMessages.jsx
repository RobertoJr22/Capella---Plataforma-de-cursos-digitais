import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight, Inbox, Mail, MessageCircle, Phone } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { EmptyState, Field, PageLoading } from '../../components/ui';
import { PanelHeader, Pager } from '../../components/PanelLayout';
import { formatDateTime, timeAgo, firstName } from '../../utils/format';

const STATUS = {
  new: { label: 'Nova', tone: 'warning' },
  in_progress: { label: 'Em tratamento', tone: 'info' },
  closed: { label: 'Fechada', tone: 'neutral' },
};

function MsgStatus({ status }) {
  const s = STATUS[status] || STATUS.new;
  return <span className={`status status--${s.tone}`}>{s.label}</span>;
}

export default function ContactMessages() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setResult(null);
    api
      .get('/admin/contact-messages', { params: { status: status || undefined, page } })
      .then(({ data }) => setResult(data))
      .catch((err) => setError(errorMessage(err)));
  }, [status, page]);

  return (
    <div className="stack-lg">
      <PanelHeader eyebrow="Site" title="Mensagens de contacto" />
      <div className="chips chips--wrap" role="group" aria-label="Filtrar">
        {[{ key: '', label: 'Todas' }, ...Object.entries(STATUS).map(([key, v]) => ({ key, label: v.label }))].map((f) => (
          <button
            key={f.key}
            type="button"
            className="chip"
            aria-pressed={status === f.key}
            onClick={() => {
              setParams(f.key ? { status: f.key } : {}, { replace: true });
              setPage(1);
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert--danger">{error}</div>}
      {!result && !error && <PageLoading />}
      {result && result.data.length === 0 && <EmptyState icon={Inbox} title="Sem mensagens" text="Os pedidos do formulário «Fale connosco» aparecem aqui." />}

      {result && result.data.length > 0 && (
        <ul className="list-card">
          {result.data.map((m) => (
            <li key={m.id}>
              <Link to={`/admin/contacts/${m.id}`} className="list-row">
                <div className="list-row__main">
                  <strong>
                    {m.name} · {m.subject_label}
                  </strong>
                  <span className="muted clamp-1">{m.message}</span>
                </div>
                <span className="muted small nowrap">{timeAgo(m.created_at)}</span>
                <MsgStatus status={m.status} />
                <ChevronRight size={18} className="list-row__chevron" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager result={result} page={page} onPage={setPage} />
    </div>
  );
}

export function ContactMessageDetail() {
  const { id } = useParams();
  const [m, setM] = useState(null);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get(`/admin/contact-messages/${id}`)
      .then(({ data }) => {
        setM(data);
        setNotes(data.admin_notes || '');
      })
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  const save = async (changes, text) => {
    setBusy(true);
    setSaved('');
    try {
      const { data } = await api.put(`/admin/contact-messages/${m.id}`, changes);
      setM(data);
      setSaved(text);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <div className="alert alert--danger">{error}</div>;
  if (!m) return <PageLoading />;

  const phone = m.phone?.replace(/[^\d+]/g, '');
  const reply = `mailto:${m.email}?subject=${encodeURIComponent(`Capella Studio — ${m.subject_label}`)}&body=${encodeURIComponent(`Olá ${firstName(m.name)},\n\n`)}`;

  return (
    <div className="stack-lg">
      <div className="panel-head">
        <div className="stack">
          <nav className="breadcrumb breadcrumb--light" aria-label="Caminho">
            <Link to="/admin/contacts">Mensagens</Link> <span aria-hidden="true">/</span> <span aria-current="page">{m.name}</span>
          </nav>
          <h1 className="h2">{m.subject_label}</h1>
          <span className="muted">Recebida {formatDateTime(m.created_at)}</span>
        </div>
        <MsgStatus status={m.status} />
      </div>

      <div className="order__grid">
        <div className="panel">
          <h2 className="h3">{m.name}</h2>
          <p className="prose">{m.message}</p>
          <div className="toolbar">
            <a href={reply} className="btn btn--sm">
              <Mail size={16} /> Responder por email
            </a>
            {phone && (
              <>
                <a href={`tel:${phone}`} className="btn btn--outline btn--sm">
                  <Phone size={16} /> {m.phone}
                </a>
                <a href={`https://wa.me/${phone.replace('+', '')}`} target="_blank" rel="noreferrer" className="btn btn--outline btn--sm">
                  <MessageCircle size={16} /> WhatsApp
                </a>
              </>
            )}
          </div>
          <span className="muted small">{m.email}</span>
        </div>

        <div className="panel">
          <h2 className="h3">Acompanhamento</h2>
          {saved && <div className="alert alert--success">{saved}</div>}
          <div className="chips chips--wrap" role="group" aria-label="Estado">
            {Object.entries(STATUS).map(([key, v]) => (
              <button key={key} type="button" className="chip" aria-pressed={m.status === key} disabled={busy} onClick={() => save({ status: key }, 'Estado atualizado.')}>
                {v.label}
              </button>
            ))}
          </div>
          <Field label="Notas internas" id="notes" hint="Só a administração vê estas notas.">
            <textarea id="notes" className="input" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <div>
            <button type="button" className="btn btn--sm" disabled={busy || notes === (m.admin_notes || '')} onClick={() => save({ admin_notes: notes }, 'Notas guardadas.')}>
              Guardar notas
            </button>
          </div>
          {m.handler?.name && <span className="muted small">Tratada por {m.handler.name}</span>}
        </div>
      </div>
    </div>
  );
}
