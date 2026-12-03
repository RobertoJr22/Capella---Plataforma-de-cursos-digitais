import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Receipt } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { EmptyState, PageLoading } from '../../components/ui';
import { formatDate, formatKz, PAYMENT_METHOD } from '../../utils/format';
import { StatusBadge } from './OrderDetail';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/orders')
      .then(({ data }) => setOrders(data.data))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <section className="section app-page">
      <div className="container stack-lg">
        <div className="stack">
          <span className="eyebrow">A minha conta</span>
          <h1 className="h2">As minhas encomendas</h1>
        </div>

        {error && <div className="alert alert--danger">{error}</div>}
        {!orders && !error && <PageLoading />}

        {orders && orders.length === 0 && (
          <EmptyState
            icon={Receipt}
            title="Ainda não fez nenhuma encomenda"
            text="Quando comprar um curso, acompanha aqui o estado do pagamento."
            action={
              <Link to="/courses" className="btn">
                Ver cursos
              </Link>
            }
          />
        )}

        {orders && orders.length > 0 && (
          <ul className="list-card">
            {orders.map((o) => (
              <li key={o.id}>
                <Link to={`/orders/${o.id}`} className="list-row">
                  <div className="list-row__main">
                    <strong>{o.course?.title}</strong>
                    <span className="muted">
                      {o.reference} · {formatDate(o.created_at)} · {PAYMENT_METHOD[o.payment_method]}
                    </span>
                  </div>
                  <span className="list-row__amount">{formatKz(o.amount)}</span>
                  <StatusBadge status={o.status} />
                  <ChevronRight size={18} aria-hidden="true" className="list-row__chevron" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
