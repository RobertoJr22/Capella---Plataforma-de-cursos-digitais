import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ChevronRight, FileText, Receipt, XCircle } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../../api/client';
import { EmptyState, Field, Modal, PageLoading } from '../../components/ui';
import { PanelHeader, Pager } from '../../components/PanelLayout';
import { StatusBadge } from '../student/OrderDetail';
import { formatDate, formatDateTime, formatKz, openProtectedFile, PAYMENT_METHOD } from '../../utils/format';

const FILTERS = [
  { key: 'under_review', label: 'Por confirmar' },
  { key: 'awaiting_payment', label: 'A aguardar pagamento' },
  { key: 'paid', label: 'Pagas' },
  { key: 'rejected', label: 'Rejeitadas' },
  { key: '', label: 'Todas' },
];

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const status = params.has('status') ? params.get('status') : 'under_review';
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setResult(null);
    api
      .get('/orders', { params: { status: status || undefined, page } })
      .then(({ data }) => setResult(data))
      .catch((err) => setError(errorMessage(err)));
  }, [status, page]);

  return (
    <div className="stack-lg">
      <PanelHeader eyebrow="Vendas" title="Encomendas" />
      <div className="chips chips--wrap" role="group" aria-label="Filtrar por estado">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className="chip"
            aria-pressed={status === f.key}
            onClick={() => {
              setParams({ status: f.key }, { replace: true });
              setPage(1);
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert--danger">{error}</div>}
      {!result && !error && <PageLoading />}
      {result && result.data.length === 0 && <EmptyState icon={Receipt} title="Nenhuma encomenda neste estado" />}

      {result && result.data.length > 0 && (
        <ul className="list-card">
          {result.data.map((o) => (
            <li key={o.id}>
              <Link to={`/admin/orders/${o.id}`} className="list-row">
                <div className="list-row__main">
                  <strong>
                    {o.reference} · {o.user?.name}
                  </strong>
                  <span className="muted">
                    {o.course?.title} · {PAYMENT_METHOD[o.payment_method]} · {formatDate(o.created_at)}
                    {o.status === 'paid' && !o.invoice_number && ' · sem fatura'}
                  </span>
                </div>
                <span className="list-row__amount">{formatKz(o.amount)}</span>
                <StatusBadge status={o.status} />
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

function RejectModal({ order, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/orders/${order.id}/reject`, { reason: reason.trim() });
      onDone('Pagamento rejeitado. O aluno foi notificado.');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal variant="light" title="Rejeitar comprovativo" onClose={onClose}>
      <form className="form-grid modal__body" onSubmit={submit}>
        <p className="muted">O aluno recebe o motivo e pode enviar um novo comprovativo.</p>
        {error && <div className="alert alert--danger">{error}</div>}
        <Field label="Motivo" id="reason">
          <textarea
            id="reason"
            className="input"
            rows={3}
            maxLength={500}
            placeholder="Ex.: O valor transferido não corresponde ao preço do curso."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
        <div className="modal__actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn--danger" disabled={busy || !reason.trim()}>
            Rejeitar
          </button>
        </div>
      </form>
    </Modal>
  );
}

function InvoiceForm({ order, onDone }) {
  const [number, setNumber] = useState(order.invoice_number || '');
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    data.append('invoice_number', number.trim());
    if (file) data.append('invoice', file);
    setBusy(true);
    setError('');
    try {
      await api.post(`/orders/${order.id}/invoice`, data);
      setFile(null);
      onDone('Fatura registada. O aluno pode descarregá-la na encomenda.');
    } catch (err) {
      if (err.response?.status === 422) setErrors(fieldErrors(err));
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel form-grid" onSubmit={submit}>
      <h2 className="h3">Fatura</h2>
      <p className="muted small">
        Emita a fatura no software de faturação certificado e registe-a aqui (número e, se quiser, o PDF).
      </p>
      {error && <div className="alert alert--danger">{error}</div>}
      <Field label="Número da fatura" id="invoice_number" error={errors.invoice_number}>
        <input id="invoice_number" className="input" value={number} maxLength={100} onChange={(e) => setNumber(e.target.value)} placeholder="FT 2026/123" />
      </Field>
      <Field label="PDF da fatura (opcional)" id="invoice" error={errors.invoice}>
        <input id="invoice" type="file" accept="application/pdf" className="input" onChange={(e) => setFile(e.target.files[0] || null)} />
      </Field>
      <div className="toolbar">
        <button type="submit" className="btn btn--sm" disabled={busy || !number.trim()}>
          {busy ? 'A guardar…' : 'Registar fatura'}
        </button>
        {order.has_invoice_file && (
          <button
            type="button"
            className="link-btn"
            onClick={() => openProtectedFile(api, `/orders/${order.id}/invoice`, `fatura-${order.reference}.pdf`)}
          >
            <FileText size={16} /> Ver PDF atual
          </button>
        )}
      </div>
    </form>
  );
}

export function AdminOrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [proofUrl, setProofUrl] = useState(null);
  const [proofType, setProofType] = useState('');

  const load = useCallback(
    () =>
      api
        .get(`/orders/${id}`)
        .then(({ data }) => setOrder(data))
        .catch((err) => setError(errorMessage(err))),
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  // pré-visualização do comprovativo (imagem/PDF protegido por token)
  useEffect(() => {
    if (!order?.has_proof) return undefined;
    let url;
    api
      .get(`/orders/${order.id}/proof`, { responseType: 'blob' })
      .then(({ data, headers }) => {
        url = URL.createObjectURL(new Blob([data], { type: headers['content-type'] }));
        setProofType(headers['content-type'] || '');
        setProofUrl(url);
      })
      .catch(() => setProofUrl(null));
    return () => url && URL.revokeObjectURL(url);
  }, [order?.id, order?.has_proof, order?.proof_uploaded_at]);

  const done = (text) => {
    setRejecting(false);
    setMsg({ tone: 'success', text });
    load();
  };

  const approve = async () => {
    if (!window.confirm(`Confirmar o pagamento de ${formatKz(order.amount)} e libertar o curso a ${order.user?.name}?`)) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/orders/${order.id}/approve`);
      done(data.message);
    } catch (err) {
      setMsg({ tone: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  if (error) return <div className="alert alert--danger">{error}</div>;
  if (!order) return <PageLoading />;

  const reviewable = order.status === 'under_review' || order.status === 'awaiting_payment';

  return (
    <div className="stack-lg">
      <div className="panel-head">
        <div className="stack">
          <nav className="breadcrumb breadcrumb--light" aria-label="Caminho">
            <Link to="/admin/orders">Encomendas</Link> <span aria-hidden="true">/</span> <span aria-current="page">{order.reference}</span>
          </nav>
          <h1 className="h2">{order.reference}</h1>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {msg && (
        <div className={`alert alert--${msg.tone}`} role="status">
          {msg.tone === 'success' ? <CheckCircle2 /> : <AlertCircle />} {msg.text}
        </div>
      )}

      <div className="order__grid">
        <div className="panel">
          <h2 className="h3">Detalhes</h2>
          <dl className="pay-details">
            <div>
              <dt>Aluno</dt>
              <dd>
                <strong>{order.user?.name}</strong> <span className="muted">{order.user?.email}</span>
              </dd>
            </div>
            <div>
              <dt>Curso</dt>
              <dd>{order.course?.title}</dd>
            </div>
            <div>
              <dt>Valor</dt>
              <dd>
                <strong>{formatKz(order.amount)}</strong> · {PAYMENT_METHOD[order.payment_method]}
              </dd>
            </div>
            <div>
              <dt>Criada</dt>
              <dd>{formatDateTime(order.created_at)}</dd>
            </div>
            {order.proof_uploaded_at && (
              <div>
                <dt>Comprovativo enviado</dt>
                <dd>{formatDateTime(order.proof_uploaded_at)}</dd>
              </div>
            )}
            {order.reviewed_at && (
              <div>
                <dt>Verificada</dt>
                <dd>
                  {formatDateTime(order.reviewed_at)} {order.reviewer?.name && `por ${order.reviewer.name}`}
                </dd>
              </div>
            )}
            {order.rejection_reason && order.status === 'rejected' && (
              <div>
                <dt>Motivo da rejeição</dt>
                <dd>{order.rejection_reason}</dd>
              </div>
            )}
          </dl>

          {reviewable && (
            <div className="toolbar">
              <button type="button" className="btn btn--accent" onClick={approve} disabled={busy}>
                <CheckCircle2 size={18} /> Confirmar pagamento
              </button>
              {order.status === 'under_review' && (
                <button type="button" className="btn btn--outline" onClick={() => setRejecting(true)} disabled={busy}>
                  <XCircle size={18} /> Rejeitar
                </button>
              )}
            </div>
          )}
          {order.status === 'awaiting_payment' && (
            <p className="muted small">O aluno ainda não enviou comprovativo. Só confirme se verificou o pagamento por outra via.</p>
          )}
        </div>

        <div className="panel">
          <h2 className="h3">Comprovativo</h2>
          {!order.has_proof && <p className="muted">Ainda não foi enviado.</p>}
          {order.has_proof && !proofUrl && <PageLoading />}
          {proofUrl &&
            (proofType.startsWith('image/') ? (
              <a href={proofUrl} target="_blank" rel="noreferrer" className="proof-preview">
                <img src={proofUrl} alt="Comprovativo de pagamento" />
              </a>
            ) : (
              <a href={proofUrl} target="_blank" rel="noreferrer" className="btn btn--outline">
                <FileText size={18} /> Abrir PDF
              </a>
            ))}
        </div>
      </div>

      {order.status === 'paid' && <InvoiceForm order={order} onDone={done} />}
      {rejecting && <RejectModal order={order} onClose={() => setRejecting(false)} onDone={done} />}
    </div>
  );
}
