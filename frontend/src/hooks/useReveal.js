import { useEffect, useRef } from 'react';

/**
 * Anima a entrada dos elementos com a classe .reveal quando aparecem no ecrã.
 * Aplica-se ao contentor devolvido (ref) e a todos os .reveal lá dentro —
 * incluindo os que surgem mais tarde (ex.: cursos carregados da API).
 */
export default function useReveal() {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;

    const collect = (node) => {
      if (!(node instanceof Element)) return [];
      const list = [...node.querySelectorAll('.reveal:not(.is-visible)')];
      if (node.classList.contains('reveal') && !node.classList.contains('is-visible')) list.unshift(node);
      return list;
    };

    if (!('IntersectionObserver' in window)) {
      collect(root).forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    collect(root).forEach((el) => io.observe(el));

    const mo = new MutationObserver((mutations) => {
      mutations.forEach((m) => m.addedNodes.forEach((n) => collect(n).forEach((el) => io.observe(el))));
    });
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return ref;
}
