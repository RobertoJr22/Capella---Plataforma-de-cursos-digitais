import { Link } from 'react-router-dom';
import { SITE } from '../config/site';

/**
 * Logotipo da KAPELLA Studio.
 * A imagem original tem fundo preto: em fundos escuros usa-se "screen" (o preto desaparece);
 * em fundos claros inverte-se as cores e usa-se "multiply" (o branco desaparece).
 * Quando houver a versão vetorial (SVG/PNG transparente) basta trocar o ficheiro.
 */
export function LogoMark({ variant = 'light', size = 40, className = '' }) {
  return (
    <img
      src="/brand/capella-logo.jpg"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={`logo-mark logo-mark--${variant} ${className}`}
    />
  );
}

export default function Logo({ variant = 'light', to = '/', onClick }) {
  return (
    <Link to={to} className={`logo logo--${variant}`} onClick={onClick} aria-label={`${SITE.name}, página inicial`}>
      <LogoMark variant={variant} size={44} />
      <span className="logo__text">
        <span className="logo__name">KAPELLA</span>
        <span className="logo__sub">Studio</span>
      </span>
    </Link>
  );
}
