import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/** Aviso fixo no fundo do ecrã enquanto o aparelho estiver sem internet */
export default function OfflineNotice() {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="offline-notice" role="status" aria-live="polite">
      <WifiOff size={18} aria-hidden="true" />
      <span>Está sem ligação à internet. Algumas partes do site podem não funcionar até voltar a ligação.</span>
    </div>
  );
}
