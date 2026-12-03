import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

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
  return (
    <>
      <a href="#conteudo" className="skip-link">Saltar para o conteúdo</a>
      <ScrollManager />
      <Navbar />
      <main id="conteudo">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
