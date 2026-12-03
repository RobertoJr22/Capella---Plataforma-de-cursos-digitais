import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import ErrorBoundary from './ErrorBoundary';
import OfflineNotice from './OfflineNotice';

/** Volta ao topo ao mudar de página (ou desce até à âncora, ex.: /services#floor_plans) */
function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

export default function Layout() {
  const { pathname } = useLocation();

  return (
    <>
      <a href="#conteudo" className="skip-link">Saltar para o conteúdo</a>
      <ScrollManager />
      <Navbar />
      <main id="conteudo">
        {/* um erro numa página não derruba o menu; mudar de página limpa o erro */}
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
      <OfflineNotice />
    </>
  );
}
