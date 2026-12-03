import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Building2, Smartphone, Wallet } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { CourseCover } from '../../components/CourseCard';
import { PageLoading } from '../../components/ui';
import { formatKz, isFree } from '../../utils/format';
import { SITE } from '../../config/site';

const METHOD_ICON = { bank_transfer: Building2, multicaixa_express: Smartphone, paypay: Wallet };
const METHOD_HINT = {
  bank_transfer: 'Transferência ou depósito para o IBAN da Capella Studio.',
  multicaixa_express: 'Pague pela app Multicaixa Express para o número indicado.',
  paypay: 'Pague pela app PayPay para o número indicado.',
};

export default function Checkout() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [methods, setMethods] = useState([]);
  const [method, setMethod] = useState('bank_transfer');
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.get(`/courses/${slug}`), api.get('/payment-methods')])
      .then(([c, m]) => {
        setCourse(c.data);
        setMethods(m.data.methods);
        setMethod(m.data.methods[0]?.key || '');
        setState('ok');
      })
      .catch((err) => setState(err.response?.status === 404 ? 'missing' : 'error'));
  }, [slug]);

  if (state === 'loading') return <PageLoading />;
  if (state === 'missing') return <Navigate to="/courses" replace />;
  if (state === 'error') {
    return (
      <div className="container section">
        <div className="alert alert--danger">Não foi possível carregar o curso. Tente novamente.</div>
      </div>
    );
  }

  // Estados em que não faz sentido comprar
  if (['active', 'completed'].includes(course.enrollment?.status)) return <Navigate to={`/learn/${course.slug}`} replace />;
  if (course.open_order) return <Navigate to={`/orders/${course.open_order.id}`} replace />;
  if (isFree(course)) return <Navigate to={`/courses/${course.slug}`} replace />;

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/orders', { course_id: course.id, payment_method: method });
      navigate(`/orders/${data.order.id}`, { replace: true });
    } catch (err) {
      if (err.response?.status === 409 && err.response.data?.order) {
        navigate(`/orders/${err.response.data.order.id}`, { replace: true });
        return;
      }
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <section className="section app-page">
      <div className="container checkout">
        <div className="stack">
          <nav className="breadcrumb breadcrumb--light" aria-label="Caminho">
            <Link to="/courses">Cursos</Link> <span aria-hidden="true">/</span>{' '}
            <Link to={`/courses/${course.slug}`}>{course.title}</Link> <span aria-hidden="true">/</span>{' '}
            <span aria-current="page">Comprar</span>
          </nav>
          <h1 className="h2">Finalizar compra</h1>
          <p className="muted">
            Escolha como prefere pagar. Na página seguinte mostramos os dados para pagamento e pode enviar o comprovativo.
          </p>

          <fieldset className="method-list">
            <legend className="sr-only">Método de pagamento</legend>
            {methods.length === 0 && (
              <div className="alert alert--danger">
                Os pagamentos online ainda não estão disponíveis. Contacte-nos: {SITE.contacts.phone}.
              </div>
            )}
            {methods.map((m) => {
              const Icon = METHOD_ICON[m.key] || Wallet;
              return (
                <label key={m.key} className={`method ${method === m.key ? 'method--active' : ''}`}>
                  <input type="radio" name="method" value={m.key} checked={method === m.key} onChange={() => setMethod(m.key)} />
                  <span className="method__icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <span>
                    <strong>{m.label}</strong>
                    <small>{METHOD_HINT[m.key]}</small>
                  </span>
                </label>
              );
            })}
          </fieldset>

          <ol className="steps-hint">
            <li>Confirme a encomenda e receba uma referência.</li>
            <li>Pague e envie o comprovativo (foto ou PDF).</li>
            <li>Após confirmação, o curso fica disponível e recebe uma notificação.</li>
          </ol>
        </div>

        <aside className="summary-card">
          <div className="summary-card__course">
            <div className="summary-card__thumb">
              {course.thumbnail_url ? <img src={course.thumbnail_url} alt="" /> : <CourseCover title={course.title} />}
            </div>
            <div>
              <strong>{course.title}</strong>
              <span className="muted">{course.instructor?.name}</span>
            </div>
          </div>
          <div className="summary-card__row">
            <span>Total</span>
            <strong className="summary-card__total">{formatKz(course.price)}</strong>
          </div>
          {error && (
            <div className="alert alert--danger" role="alert">
              <AlertCircle /> {error}
            </div>
          )}
          <button type="button" className="btn btn--accent btn--block" onClick={submit} disabled={busy || !method}>
            {busy ? 'A criar encomenda…' : 'Confirmar encomenda'} <ArrowRight className="icon-shift" />
          </button>
          <p className="purchase-card__note">Só paga depois de confirmar. Pode cancelar enquanto o pagamento não for verificado.</p>
        </aside>
      </div>
    </section>
  );
}
