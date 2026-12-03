import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, MailCheck } from 'lucide-react';
import api, { errorMessage } from '../../api/client';
import { Field } from '../../components/ui';
import AuthLayout from './AuthLayout';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/forgot-password', { email: email.trim() });
      setSent(data.message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Recuperar acesso"
      subtitle="Indique o seu email e enviamos um link para criar uma nova palavra-passe."
      footer={<Link to="/login">← Voltar a entrar</Link>}
    >
      {sent ? (
        <div className="success-panel">
          <MailCheck aria-hidden="true" />
          <p>{sent}</p>
        </div>
      ) : (
        <form className="form-grid" onSubmit={onSubmit} noValidate>
          {error && (
            <div className="alert alert--danger" role="alert">
              <AlertCircle /> {error}
            </div>
          )}
          <Field label="Email" id="email">
            <input id="email" type="email" className="input" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <button type="submit" className="btn btn--block" disabled={busy || !email}>
            {busy ? 'A enviar…' : 'Enviar link'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
