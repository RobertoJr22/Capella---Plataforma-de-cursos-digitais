import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Field } from '../../components/ui';
import AuthLayout, { PasswordInput } from './AuthLayout';

export default function Login() {
  const { login } = useAuth();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const next = params.get('next');
  const keepNext = next ? `?next=${encodeURIComponent(next)}` : '';

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email.trim(), form.password);
      // o GuestRoute redireciona para ?next= ou para o painel do perfil
    } catch (err) {
      setError(err.response?.status === 401 ? 'Email ou palavra-passe incorretos.' : errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Bem-vindo de volta"
      subtitle="Entre para continuar os seus cursos."
      footer={
        <>
          <span>
            Ainda não tem conta? <Link to={`/register${keepNext}`}>Criar conta</Link>
          </span>
          <Link to="/forgot-password">Esqueceu-se da palavra-passe?</Link>
        </>
      }
    >
      <form className="form-grid" onSubmit={onSubmit} noValidate>
        {error && (
          <div className="alert alert--danger" role="alert">
            <AlertCircle /> {error}
          </div>
        )}
        <Field label="Email" id="email">
          <input id="email" name="email" type="email" className="input" autoComplete="email" required value={form.email} onChange={onChange} />
        </Field>
        <Field label="Palavra-passe" id="password">
          <PasswordInput id="password" name="password" autoComplete="current-password" required value={form.password} onChange={onChange} />
        </Field>
        <button type="submit" className="btn btn--block" disabled={busy}>
          {busy ? 'A entrar…' : 'Entrar'}
        </button>
      </form>
    </AuthLayout>
  );
}
