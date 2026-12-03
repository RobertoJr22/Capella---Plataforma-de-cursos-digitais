import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { errorMessage, fieldErrors } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Field } from '../../components/ui';
import AuthLayout, { PasswordInput } from './AuthLayout';

export default function Register() {
  const { register } = useAuth();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const next = params.get('next');
  const keepNext = next ? `?next=${encodeURIComponent(next)}` : '';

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
      await register({ ...form, name: form.name.trim(), email: form.email.trim() });
    } catch (err) {
      if (err.response?.status === 409) setErrors({ email: 'Já existe uma conta com este email.' });
      else if (err.response?.status === 422) setErrors(fieldErrors(err));
      else setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Criar conta"
      subtitle="A conta é gratuita. Depois pode inscrever-se nos cursos gratuitos ou comprar outros."
      footer={
        <span>
          Já tem conta? <Link to={`/login${keepNext}`}>Entrar</Link>
        </span>
      }
    >
      <form className="form-grid" onSubmit={onSubmit} noValidate>
        {error && (
          <div className="alert alert--danger" role="alert">
            <AlertCircle /> {error}
          </div>
        )}
        <Field label="Nome completo" id="name" error={errors.name}>
          <input id="name" name="name" className="input" autoComplete="name" required value={form.name} onChange={onChange} aria-invalid={!!errors.name || undefined} />
        </Field>
        <Field label="Email" id="email" error={errors.email}>
          <input id="email" name="email" type="email" className="input" autoComplete="email" required value={form.email} onChange={onChange} aria-invalid={!!errors.email || undefined} />
        </Field>
        <Field label="Palavra-passe" id="password" error={errors.password} hint="Mínimo de 8 caracteres.">
          <PasswordInput id="password" name="password" autoComplete="new-password" required value={form.password} onChange={onChange} invalid={!!errors.password} />
        </Field>
        <Field label="Confirmar palavra-passe" id="password_confirmation" error={errors.password_confirmation}>
          <PasswordInput id="password_confirmation" name="password_confirmation" autoComplete="new-password" required value={form.password_confirmation} onChange={onChange} invalid={!!errors.password_confirmation} />
        </Field>
        <button type="submit" className="btn btn--block" disabled={busy}>
          {busy ? 'A criar conta…' : 'Criar conta'}
        </button>
      </form>
    </AuthLayout>
  );
}
