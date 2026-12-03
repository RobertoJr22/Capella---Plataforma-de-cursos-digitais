import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Users as UsersIcon } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, Field, Modal, PageLoading } from '../../components/ui';
import { PanelHeader, Pager } from '../../components/PanelLayout';
import { PasswordInput } from '../auth/AuthLayout';
import { formatDate } from '../../utils/format';

const ROLES = { student: 'Estudante', instructor: 'Instrutor', admin: 'Administrador' };
const FILTERS = [
  { key: '', label: 'Todos' },
  { key: 'instructor', label: 'Instrutores' },
  { key: 'admin', label: 'Administradores' },
  { key: 'student', label: 'Estudantes' },
];

function UserForm({ user, onClose, onSaved }) {
  const editing = Boolean(user);
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || 'instructor',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!form.name.trim()) local.name = 'Indique o nome.';
    if (!form.email.trim()) local.email = 'Indique o email.';
    if (!editing && form.password.length < 8) local.password = 'Mínimo de 8 caracteres.';
    if (editing && form.password && form.password.length < 8) local.password = 'Mínimo de 8 caracteres.';
    setErrors(local);
    if (Object.keys(local).length) return;

    const payload = { name: form.name.trim(), email: form.email.trim(), role: form.role };
    if (form.password) payload.password = form.password;

    setBusy(true);
    setError('');
    try {
      if (editing) await api.put(`/admin/users/${user.id}`, payload);
      else await api.post('/admin/users', payload);
      onSaved(editing ? 'Conta atualizada.' : 'Conta criada. Envie o email e a palavra-passe à pessoa. Depois ela pode mudar a palavra-passe no perfil.');
    } catch (err) {
      if (err.response?.status === 422 && err.response.data?.errors) setErrors(fieldErrors(err));
      else setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal variant="light" title={editing ? 'Editar conta' : 'Nova conta'} onClose={onClose}>
      <form className="form-grid modal__body" onSubmit={submit} noValidate>
        {!editing && <p className="muted small">Os instrutores são funcionários da organização. Os estudantes criam a própria conta no site.</p>}
        {error && <div className="alert alert--danger">{error}</div>}
        <Field label="Nome" id="u-name" error={errors.name}>
          <input id="u-name" name="name" className="input" value={form.name} onChange={onChange} />
        </Field>
        <Field label="Email" id="u-email" error={errors.email}>
          <input id="u-email" name="email" type="email" className="input" value={form.email} onChange={onChange} />
        </Field>
        <Field label="Perfil" id="u-role" error={errors.role}>
          <select id="u-role" name="role" className="input" value={form.role} onChange={onChange}>
            {Object.entries(ROLES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label={editing ? 'Nova palavra-passe (opcional)' : 'Palavra-passe inicial'}
          id="u-password"
          error={errors.password}
          hint={editing ? 'Deixe vazio para manter a atual.' : 'Mínimo de 8 caracteres.'}
        >
          <PasswordInput id="u-password" name="password" autoComplete="new-password" value={form.password} onChange={onChange} invalid={!!errors.password} />
        </Field>
        <div className="modal__actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'A guardar…' : editing ? 'Guardar' : 'Criar conta'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Users() {
  const { user: me } = useAuth();
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(undefined);
  const [msg, setMsg] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(term.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [term]);

  useEffect(() => {
    setResult(null);
    api
      .get('/admin/users', { params: { role: role || undefined, q: q || undefined, page } })
      .then(({ data }) => setResult(data))
      .catch((err) => setError(errorMessage(err)));
  }, [role, q, page, reload]);

  return (
    <div className="stack-lg">
      <PanelHeader eyebrow="Administração" title="Utilizadores">
        <button type="button" className="btn btn--accent btn--sm" onClick={() => setEditing(null)}>
          <Plus size={16} /> Nova conta
        </button>
      </PanelHeader>

      <div className="catalog-toolbar" style={{ marginBottom: 0 }}>
        <label className="input-icon">
          <span className="sr-only">Pesquisar</span>
          <Search aria-hidden="true" />
          <input type="search" className="input" placeholder="Nome ou email…" value={term} onChange={(e) => setTerm(e.target.value)} />
        </label>
        <div className="chips chips--wrap" role="group" aria-label="Filtrar por perfil">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className="chip"
              aria-pressed={role === f.key}
              onClick={() => {
                setRole(f.key);
                setPage(1);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="alert alert--success">{msg}</div>}
      {error && <div className="alert alert--danger">{error}</div>}
      {!result && !error && <PageLoading />}
      {result && result.data.length === 0 && <EmptyState icon={UsersIcon} title="Nenhum utilizador encontrado" />}

      {result && result.data.length > 0 && (
        <div className="table-wrap">
          <table className="table table--stack">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Perfil</th>
                <th>Desde</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {result.data.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong> {u.id === me.id && <span className="badge badge--accent">Você</span>}
                    <span className="muted small block">{u.email}</span>
                  </td>
                  <td data-label="Perfil">
                    <span className={`role role--${u.role}`}>{ROLES[u.role]}</span>
                  </td>
                  <td className="nowrap" data-label="Desde">{formatDate(u.created_at)}</td>
                  <td className="table__actions table__actions--corner">
                    <button type="button" className="icon-btn icon-btn--plain" onClick={() => setEditing(u)} aria-label={`Editar ${u.name}`}>
                      <Pencil size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager result={result} page={page} onPage={setPage} />

      {editing !== undefined && (
        <UserForm
          user={editing}
          onClose={() => setEditing(undefined)}
          onSaved={(text) => {
            setEditing(undefined);
            setMsg(text);
            setReload((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}
