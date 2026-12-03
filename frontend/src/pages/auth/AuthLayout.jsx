import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { LogoMark } from '../../components/Logo';
import { SITE } from '../../config/site';

/** Layout das páginas de autenticação: painel escuro com a marca + formulário */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <aside className="auth__aside section--dark blueprint" aria-hidden="true">
        <LogoMark variant="light" size={72} />
        <p className="auth__quote">
          Cursos de desenho e projeto dados por <span className="italic-accent">arquitetos</span>.
        </p>
        <span className="muted">{SITE.name} · {SITE.tagline}</span>
      </aside>
      <div className="auth__main">
        <div className="auth__panel">
          <div className="stack">
            <h1 className="h2">{title}</h1>
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          {children}
          {footer && <div className="auth__links">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

/** Campo de palavra-passe com botão mostrar/esconder */
export function PasswordInput({ id, invalid, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="password-field">
      <input
        id={id}
        className="input"
        type={show ? 'text' : 'password'}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        {...props}
      />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
