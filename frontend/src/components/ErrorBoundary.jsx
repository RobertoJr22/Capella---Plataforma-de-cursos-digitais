import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

const RELOAD_FLAG = 'kapella_chunk_reload';

/** Erro ao carregar um pedaço do site (acontece quando sai uma versão nova enquanto a página está aberta) */
const isChunkError = (error) =>
  /ChunkLoadError|Loading chunk [\w-]+ failed|Loading CSS chunk|dynamically imported module/i.test(
    `${error?.name || ''} ${error?.message || ''}`
  );

/**
 * Apanha erros de uma parte do site para não deixar o ecrã em branco.
 * Mostra uma mensagem com botões para tentar outra vez ou voltar ao início.
 * Use key={pathname} para limpar o erro ao mudar de página.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // versão nova publicada: recarrega uma vez para ir buscar os ficheiros novos
    if (isChunkError(error)) {
      try {
        if (!sessionStorage.getItem(RELOAD_FLAG)) {
          sessionStorage.setItem(RELOAD_FLAG, '1');
          window.location.reload();
          return;
        }
      } catch {
        /* armazenamento indisponível */
      }
    }
    // fica na consola para diagnóstico (não é mostrado ao utilizador)
    // eslint-disable-next-line no-console
    console.error('Erro na página:', error, info?.componentStack);
  }

  componentDidMount() {
    try {
      sessionStorage.removeItem(RELOAD_FLAG);
    } catch {
      /* ignorar */
    }
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const { full } = this.props;

    return (
      <div className={`error-screen ${full ? 'error-screen--full' : ''}`} role="alert">
        <AlertTriangle aria-hidden="true" />
        <h1 className="h3">Algo correu mal nesta página</h1>
        <p className="muted">
          Pedimos desculpa. Tente outra vez; se o problema continuar, volte ao início ou contacte-nos.
        </p>
        <div className="error-screen__actions">
          <button type="button" className="btn" onClick={() => window.location.reload()}>
            <RefreshCw size={16} aria-hidden="true" /> Tentar outra vez
          </button>
          <a href="/" className="btn btn--outline">
            Voltar ao início
          </a>
        </div>
      </div>
    );
  }
}
