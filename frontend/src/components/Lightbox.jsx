import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * Visualizador de imagens em ecrã inteiro.
 * Setas do teclado, Esc para fechar, e no telemóvel deslizar para o lado.
 */
export default function Lightbox({ images, index, onChange, onClose, title }) {
  const touch = useRef(null);
  const closeRef = useRef(null);
  const count = images.length;
  const image = images[index];

  const go = useCallback((dir) => onChange((index + dir + count) % count), [index, count, onChange]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [go, onClose]);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  // pré-carrega as vizinhas para a troca ser imediata
  useEffect(() => {
    if (count < 2) return;
    [images[(index + 1) % count], images[(index - 1 + count) % count]].forEach((img) => {
      const pre = new Image();
      pre.src = img.url;
    });
  }, [images, index, count]);

  const onTouchStart = (e) => {
    touch.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touch.current == null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    touch.current = null;
    if (Math.abs(dx) > 50 && count > 1) go(dx < 0 ? 1 : -1);
  };

  if (!image) return null;

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`Imagens de ${title}`} onClick={onClose}>
      <div className="lightbox__top" onClick={(e) => e.stopPropagation()}>
        <span className="lightbox__counter">
          {index + 1} / {count}
        </span>
        <button ref={closeRef} type="button" className="lightbox__btn" onClick={onClose} aria-label="Fechar">
          <X />
        </button>
      </div>

      <figure className="lightbox__figure" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <img key={image.id} src={image.url} alt={image.caption || title} onClick={(e) => e.stopPropagation()} />
        {image.caption && <figcaption onClick={(e) => e.stopPropagation()}>{image.caption}</figcaption>}
      </figure>

      {count > 1 && (
        <>
          <button
            type="button"
            className="lightbox__btn lightbox__nav lightbox__nav--prev"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
            aria-label="Imagem anterior"
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            className="lightbox__btn lightbox__nav lightbox__nav--next"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
            aria-label="Imagem seguinte"
          >
            <ChevronRight />
          </button>
        </>
      )}
    </div>,
    document.body
  );
}
