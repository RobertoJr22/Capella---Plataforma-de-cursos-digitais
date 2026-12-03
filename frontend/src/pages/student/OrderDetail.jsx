import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Copy, FileText, Printer, Upload, X } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { EmptyState, PageLoading } from '../../components/ui';
import { SITE } from '../../config/site';
import { formatDateTime, formatKz, openProtectedFile, ORDER_STATUS, PAYMENT_METHOD } from '../../utils/format';

const DETAIL_LABELS = { bank: 'Banco', account_holder: 'Titular', iban: 'IBAN', phone: 'Número' };

export function StatusBadge({ status }) {
  const s = ORDER_STATUS[status] || { label: status, tone: 'neutral' };
  return <span className={`status status--${s.tone}`}>{s.label}</span>;
}

function CopyValue({ value }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* sem permissão de clipboard */
    }
  };
  return (
    <button type="button" className="copy-btn" onClick={copy} aria-label={`Copiar ${value}`}>
      {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />} {copied ? 'Copiado' : 'Copiar'}
    </button>
  );
}

const STEPS = [
  { key: 'created', label: 'Encomenda criada' },
  { key: 'proof', label: 'Comprovativo enviado' },
  { key: 'paid', label: 'Pagamento confirmado' },
];

function Stepper({ order }) {
  const done = {
    created: true,
    proof: order.has_proof && order.status !== 'rejected',
    paid: order.status === 'paid',
  };
  return (
    <ol className="stepper">
      {STEPS.map((s, i) => (
        <li key={s.key} className={done[s.key] ? 'is-done' : ''}>
          <span className="stepper__dot">{done[s.key] ? <CheckCircle2 size={16} /> : i + 1}</span>
          {s.label}
        </li>
      ))}
    </ol>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [state, setState] = useState('loading');
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState('');
  const input = useRef(null);

  const load = useCallback(
    () =>
      api
        .get(`/orders/${id}`)
        .then(({ data }) => {
          setOrder(data);
          setState('ok');
        })
        .catch((err) => setState([403, 404].includes(err.response?.status) ? 'missing' : 'error')),
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  if (state === 'loading') return <PageLoading />;
  if (state !== 'ok') {
    return (
      <div className="container section">
        <EmptyState
          icon={AlertCircle}
          title={state === 'missing' ? 'Encomenda não encontrada' : 'Não foi possível carregar a encomenda'}
          action={
            <Link to="/orders" className="btn btn--outline">
              Ver as minhas encomendas
            </Link>
          }
        />
      </div>
    );
  }

  const open = ['awaiting_payment', 'under_review', 'rejected'].includes(order.status);
  const canUpload = open;
  const pi = order.payment_instructions;

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setMsg({ tone: 'danger', text: 'O ficheiro tem mais de 5 MB.' });
      return;
    }
    setBusy('upload');
    setMsg(null);
    const form = new FormData();
    form.append('proof', file);
    try {
      const { data } = await api.post(`/orders/${order.id}/proof`, form);
      setMsg({ tone: 'success', text: data.message });
      setFile(null);
      if (input.current) input.current.value = '';
      await load();
    } catch (err) {
      setMsg({ tone: 'danger', text: errorMessage(err, 'Não foi possível enviar o comprovativo.') });
    } finally {
      setBusy('');
    }
  };

  const cancel = async () => {
    if (!window.confirm('Cancelar esta encomenda?')) return;
    setBusy('cancel');
    try {
      await api.post(`/orders/${order.id}/cancel`);
      await load();
    } catch (err) {
      setMsg({ tone: 'danger', text: errorMessage(err) });
    } finally {
      setBusy('');
    }
  };

  const details = Object.entries(pi?.details || {}).filter(([, v]) => v);

  return (
    <section className="section app-page">
      <div className="container order">
        <div className="order__head">
          <div className="stack">
            <nav className="breadcrumb breadcrumb--light" aria-label="Caminho">
              <Link to="/orders">Encomendas</Link> <span aria-hidden="true">/</span>{' '}
              <span aria-current="page">{order.reference}</span>
            </nav>
            <h1 className="h2">Encomenda {order.reference}</h1>
            <p className="muted">
              {order.course?.title} · {formatKz(order.amount)} · {PAYMENT_METHOD[order.payment_method]}
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        {order.status !== 'canceled' && <Stepper order={order} />}

        {msg && (
          <div className={`alert alert--${msg.tone}`} role="status">
            {msg.tone === 'success' ? <CheckCircle2 /> : <AlertCircle />} {msg.text}
          </div>
        )}

        {order.status === 'rejected' && (
          <div className="alert alert--danger">
            <AlertCircle />
            <span>
              <strong>O comprovativo foi rejeitado.</strong> {order.rejection_reason} Envie um novo comprovativo abaixo.
            </span>
          </div>
        )}

        {order.status === 'under_review' && (
          <div className="alert alert--warning">
            <AlertCircle /> Recebemos o comprovativo e estamos a verificar o pagamento. Vai receber uma notificação.
          </div>
        )}

        {order.status === 'paid' && (
          <div className="panel panel--success">
            <CheckCircle2 aria-hidden="true" />
            <div className="stack">
              <h2 className="h3">Pagamento confirmado</h2>
              <p className="muted">Confirmado em {formatDateTime(order.paid_at)}. O curso já está disponível.</p>
              <div className="cta__actions">
                <Link to={`/learn/${order.course?.slug}`} className="btn btn--accent">
                  Começar o curso
                </Link>
                <button type="button" className="btn btn--outline" onClick={() => window.print()}>
                  <Printer size={18} /> Imprimir recibo
                </button>
                {order.has_invoice_file && (
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => openProtectedFile(api, `/orders/${order.id}/invoice`, `fatura-${order.reference}.pdf`)}
                  >
                    <FileText size={18} /> Fatura {order.invoice_number}
                  </button>
                )}
              </div>
              {!order.has_invoice_file && order.invoice_number && (
                <p className="muted">Fatura n.º {order.invoice_number}</p>
              )}
            </div>
          </div>
        )}

        {open && pi && (
          <div className="order__grid">
            <div className="panel">
              <h2 className="h3">1. Faça o pagamento</h2>
              <dl className="pay-details">
                <div>
                  <dt>Referência</dt>
                  <dd>
                    <strong>{pi.reference}</strong> <CopyValue value={pi.reference} />
                  </dd>
                </div>
                <div>
                  <dt>Valor</dt>
                  <dd>
                    <strong>{formatKz(pi.amount)}</strong>
                  </dd>
                </div>
                {details.map(([k, v]) => (
                  <div key={k}>
                    <dt>{DETAIL_LABELS[k] || k}</dt>
                    <dd>
                      <strong>{v}</strong> {(k === 'iban' || k === 'phone') && <CopyValue value={v} />}
                    </dd>
                  </div>
                ))}
              </dl>
              {details.length === 0 && (
                <p className="muted">
                  Os dados de pagamento ainda não estão configurados. Contacte-nos: {SITE.contacts.phone}.
                </p>
              )}
              <p className="muted small">{pi.note}</p>
            </div>

            <form className="panel" onSubmit={upload}>
              <h2 className="h3">2. Envie o comprovativo</h2>
              {order.has_proof && order.status === 'under_review' && (
                <p className="muted">Comprovativo enviado em {formatDateTime(order.proof_uploaded_at)}. Pode substituí-lo se necessário.</p>
              )}
              {canUpload && (
                <>
                  <label className={`dropzone ${file ? 'dropzone--filled' : ''}`}>
                    <Upload aria-hidden="true" />
                    <span>{file ? file.name : 'Escolher ficheiro (JPG, PNG ou PDF, até 5 MB)'}</span>
                    <input
                      ref={input}
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                      onChange={(e) => setFile(e.target.files[0] || null)}
                    />
                  </label>
                  <button type="submit" className="btn btn--block" disabled={!file || busy === 'upload'}>
                    {busy === 'upload' ? 'A enviar…' : 'Enviar comprovativo'}
                  </button>
                </>
              )}
              {order.has_proof && (
                <button type="button" className="link-btn" onClick={() => openProtectedFile(api, `/orders/${order.id}/proof`)}>
                  Ver comprovativo enviado
                </button>
              )}
            </form>
          </div>
        )}

        {open && (
          <button type="button" className="link-btn link-btn--danger" onClick={cancel} disabled={busy === 'cancel'}>
            <X size={16} /> Cancelar encomenda
          </button>
        )}

        {/* Recibo (só aparece na impressão) */}
        {order.status === 'paid' && (
          <div className="receipt" aria-hidden="true">
            <h2>Recibo de compra · {SITE.name}</h2>
            <p>Referência: {order.reference}</p>
            <p>Cliente: {order.user?.name} ({order.user?.email})</p>
            <p>Curso: {order.course?.title}</p>
            <p>Valor: {formatKz(order.amount)}</p>
            <p>Método: {PAYMENT_METHOD[order.payment_method]}</p>
            <p>Pago em: {formatDateTime(order.paid_at)}</p>
            {order.invoice_number && <p>Fatura n.º: {order.invoice_number}</p>}
            <p className="small">Este recibo não substitui a fatura oficial.</p>
          </div>
        )}
      </div>
    </section>
  );
}
