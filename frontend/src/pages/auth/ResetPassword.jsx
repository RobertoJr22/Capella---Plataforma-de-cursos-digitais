import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../../api/client';
import { Field } from '../../components/ui';
import AuthLayout, { PasswordInput } from './AuthLayout';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const email = params.get('email') || '';
  const [form, setForm] = useState({ password: '', password_confirmation: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(token && email ? '' : 'Link incompleto. Peça um novo link de recuperação.');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const local = {};
    if (form.password.length < 8) local.password = 'A palavra-passe deve ter pelo menos 8 caracteres.';
    if (form.password !== form.password_confirmation) local.password_confirmation = 'As palavras-passe não coincidem.';
    setErrors(local);
    if (Object.keys(local).length) return;

    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/reset-password', { token, email, ...form });
      setDone(data.message);
    } catch (err) {
      if (err.response?.status === 422 && err.response.data?.errors) setErrors(fieldErrors(err));
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Nova palavra-passe"
      subtitle={email ? `Para a conta ${email}` : undefined}
      footer={<Link to="/forgot-password">Pedir um novo link</Link>}
    >
      {done ? (
        <div className="success-panel">
          <CheckCircle2 aria-hidden="true" />
          <p>{done}</p>
          <Link to="/login" className="btn">
            Entrar
          </Link>
        </div>
      ) : (
        <form className="form-grid" onSubmit={onSubmit} noValidate>
          {error && (
            <div className="alert alert--danger" role="alert">
              <AlertCircle /> {error}
            </div>
          )}
          <Field label="Nova palavra-passe" id="password" error={errors.password} hint="Mínimo de 8 caracteres.">
            <PasswordInput id="password" name="password" autoComplete="new-password" value={form.password} onChange={onChange} invalid={!!errors.password} />
          </Field>
          <Field label="Confirmar palavra-passe" id="password_confirmation" error={errors.password_confirmation}>
            <PasswordInput id="password_confirmation" name="password_confirmation" autoComplete="new-password" value={form.password_confirmation} onChange={onChange} invalid={!!errors.password_confirmation} />
          </Field>
          <button type="submit" className="btn btn--block" disabled={busy || !token}>
            {busy ? 'A guardar…' : 'Guardar palavra-passe'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
