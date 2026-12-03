import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, GraduationCap, Inbox, MessageCircleQuestion, Receipt, Wallet } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { PageLoading } from '../../components/ui';
import { PanelHeader } from '../../components/PanelLayout';
import { formatKz } from '../../utils/format';

function Stat({ icon: Icon, label, value, hint }) {
  return (
    <div className="stat">
      <span className="stat__icon">
        <Icon aria-hidden="true" />
      </span>
      <span className="stat__label">{label}</span>
      <strong className="stat__value">{value}</strong>
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}

function Todo({ to, count, children }) {
  if (!count) return null;
  return (
    <Link to={to} className="todo">
      <span className="todo__count">{count}</span>
      <span className="todo__text">{children}</span>
      <ArrowRight size={18} aria-hidden="true" />
    </Link>
  );
}

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then(({ data }) => setS(data))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="alert alert--danger">{error}</div>;
  if (!s) return <PageLoading />;

  const todos =
    (s.orders.under_review || 0) +
    (s.courses.in_review || 0) +
    (s.new_contact_messages || 0) +
    (s.unanswered_questions || 0) +
    (s.orders.paid_without_invoice || 0);

  return (
    <div className="stack-lg">
      <PanelHeader eyebrow="Administração" title="Resumo" />

      <div className="stats">
        <Stat icon={Wallet} label="Receita este mês" value={formatKz(s.revenue.this_month)} hint={`Total: ${formatKz(s.revenue.total)}`} />
        <Stat icon={Receipt} label="Vendas confirmadas" value={s.orders.paid} hint={`${s.orders.awaiting_payment} a aguardar pagamento`} />
        <Stat icon={GraduationCap} label="Alunos ativos" value={s.enrollments.active} hint={`${s.enrollments.completed} cursos concluídos`} />
        <Stat icon={BookOpen} label="Cursos publicados" value={s.courses.published || 0} hint={`${s.courses.draft || 0} em rascunho`} />
      </div>

      <section className="stack">
        <h2 className="h3">Para tratar</h2>
        {todos === 0 ? (
          <p className="muted">Está tudo em dia. 🎉</p>
        ) : (
          <div className="todos">
            <Todo to="/admin/orders?status=under_review" count={s.orders.under_review}>
              <Receipt size={16} /> Pagamentos por confirmar
            </Todo>
            <Todo to="/admin/courses?status=in_review" count={s.courses.in_review}>
              <BookOpen size={16} /> Cursos à espera de publicação
            </Todo>
            <Todo to="/admin/contacts?status=new" count={s.new_contact_messages}>
              <Inbox size={16} /> Mensagens novas do site
            </Todo>
            <Todo to="/admin/questions" count={s.unanswered_questions}>
              <MessageCircleQuestion size={16} /> Dúvidas sem resposta
            </Todo>
            <Todo to="/admin/orders?status=paid" count={s.orders.paid_without_invoice}>
              <Receipt size={16} /> Vendas pagas sem fatura registada
            </Todo>
          </div>
        )}
      </section>

      <section className="stack">
        <h2 className="h3">Utilizadores</h2>
        <div className="stats stats--sm">
          <Stat icon={GraduationCap} label="Estudantes" value={s.users.student || 0} />
          <Stat icon={BookOpen} label="Instrutores" value={s.users.instructor || 0} />
          <Stat icon={Wallet} label="Administradores" value={s.users.admin || 0} />
        </div>
      </section>
    </div>
  );
}
