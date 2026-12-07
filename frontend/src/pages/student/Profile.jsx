import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Field } from '../../components/ui';
import { PasswordInput } from '../auth/AuthLayout';

function Notice({ msg }) {
  if (!msg) return null;
  return (
    <div className={`alert alert--${msg.tone}`} role="status">
      {msg.tone === 'success' ? <CheckCircle2 /> : <AlertCircle />} {msg.text}
    </div>
  );
}

function ProfileForm() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, email: user.email, current_password: '' });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const emailChanged = form.email.trim().toLowerCase() !== user.email.toLowerCase();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMsg(null);
    try {
      const payload = { name: form.name.trim(), email: form.email.trim() };
      if (emailChanged) payload.current_password = form.current_password;
      const { data } = await api.put('/me', payload);
      setUser(data.user);
      setForm((f) => ({ ...f, current_password: '' }));
      setMsg({ tone: 'success', text: 'Dados atualizados.' });
    } catch (err) {
      if (err.response?.status === 422) setErrors(fieldErrors(err));
      else setMsg({ tone: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const changed = form.name.trim() !== user.name || form.email.trim() !== user.email;

  return (
    <form className="panel form-grid" onSubmit={submit} noValidate>
      <h2 className="h3">Dados pessoais</h2>
      <Notice msg={msg} />
      <Field label="Nome" id="name" error={errors.name}>
        <input id="name" name="name" className="input" autoComplete="name" value={form.name} onChange={onChange} aria-invalid={!!errors.name || undefined} />
      </Field>
      <Field label="Email" id="email" error={errors.email}>
        <input id="email" name="email" type="email" className="input" autoComplete="email" value={form.email} onChange={onChange} aria-invalid={!!errors.email || undefined} />
      </Field>
      {emailChanged && (
        <Field
          label="Palavra-passe atual"
          id="profile_current_password"
          error={errors.current_password}
          hint="Por segurança, confirme a palavra-passe para mudar o email."
        >
          <PasswordInput
            id="profile_current_password"
            name="current_password"
            autoComplete="current-password"
            value={form.current_password}
            onChange={onChange}
            invalid={!!errors.current_password}
          />
        </Field>
      )}
      <div>
        <button
          type="submit"
          className="btn"
          disabled={busy || !changed || !form.name.trim() || (emailChanged && !form.current_password)}
        >
          {busy ? 'A guardar…' : 'Guardar alterações'}
        </button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const empty = { current_password: '', password: '', password_confirmation: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (form.password.length < 8) local.password = 'A nova palavra-passe deve ter pelo menos 8 caracteres.';
    if (form.password !== form.password_confirmation) local.password_confirmation = 'As palavras-passe não coincidem.';
    setErrors(local);
    setMsg(null);
    if (Object.keys(local).length) return;

    setBusy(true);
    try {
      const { data } = await api.put('/me/password', form);
      setForm(empty);
      setMsg({ tone: 'success', text: data.message });
    } catch (err) {
      if (err.response?.status === 422 && err.response.data?.errors) setErrors(fieldErrors(err));
      else setMsg({ tone: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel form-grid" onSubmit={submit} noValidate>
      <h2 className="h3">Alterar palavra-passe</h2>
      <Notice msg={msg} />
      <Field label="Palavra-passe atual" id="current_password" error={errors.current_password}>
        <PasswordInput id="current_password" name="current_password" autoComplete="current-password" value={form.current_password} onChange={onChange} invalid={!!errors.current_password} />
      </Field>
      <Field label="Nova palavra-passe" id="new_password" error={errors.password} hint="Mínimo de 8 caracteres.">
        <PasswordInput id="new_password" name="password" autoComplete="new-password" value={form.password} onChange={onChange} invalid={!!errors.password} />
      </Field>
      <Field label="Confirmar nova palavra-passe" id="password_confirmation" error={errors.password_confirmation}>
        <PasswordInput id="password_confirmation" name="password_confirmation" autoComplete="new-password" value={form.password_confirmation} onChange={onChange} invalid={!!errors.password_confirmation} />
      </Field>
      <div>
        <button type="submit" className="btn" disabled={busy || !form.current_password || !form.password}>
          {busy ? 'A guardar…' : 'Alterar palavra-passe'}
        </button>
      </div>
    </form>
  );
}

export default function Profile() {
  return (
    <section className="section app-page">
      <div className="container container--md stack-lg">
        <div className="stack">
          <span className="eyebrow">A minha conta</span>
          <h1 className="h2">O meu perfil</h1>
        </div>
        <ProfileForm />
        <PasswordForm />
      </div>
    </section>
  );
}
