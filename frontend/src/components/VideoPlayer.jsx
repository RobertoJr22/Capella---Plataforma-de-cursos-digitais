import { useEffect, useRef } from 'react';
import Plyr from 'plyr';
import 'plyr/dist/plyr.css';

const FILE_EXT = /\.(mp4|webm|ogv|ogg|mov|m4v)(\?|#|$)/i;

/**
 * Descobre como reproduzir a aula:
 * - ficheiro carregado na plataforma (URL assinado) ou link direto para .mp4/.webm → leitor HTML5
 * - YouTube / Vimeo → leitor incorporado (mesmos controlos)
 * - outro link → null (mostra-se um botão para abrir)
 */
export function videoSource(lesson) {
  if (!lesson) return null;
  if (lesson.video_file_url) return { provider: 'html5', src: lesson.video_file_url };

  const url = lesson.video_url;
  if (!url) return null;

  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const id = u.searchParams.get('v') || u.pathname.split('/').filter(Boolean).pop();
      return id ? { provider: 'youtube', id } : null;
    }
    if (host === 'youtu.be') return { provider: 'youtube', id: u.pathname.slice(1) };
    if (host.endsWith('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean).find((p) => /^\d+$/.test(p));
      return id ? { provider: 'vimeo', id } : null;
    }
  } catch {
    return null;
  }

  return FILE_EXT.test(url) ? { provider: 'html5', src: url } : null;
}

const I18N = {
  restart: 'Recomeçar',
  rewind: 'Recuar {seektime}s',
  play: 'Reproduzir',
  pause: 'Pausa',
  fastForward: 'Avançar {seektime}s',
  seek: 'Procurar',
  played: 'Reproduzido',
  buffered: 'Carregado',
  currentTime: 'Tempo atual',
  duration: 'Duração',
  volume: 'Volume',
  mute: 'Sem som',
  unmute: 'Com som',
  enterFullscreen: 'Ecrã inteiro',
  exitFullscreen: 'Sair do ecrã inteiro',
  settings: 'Definições',
  speed: 'Velocidade',
  normal: 'Normal',
  quality: 'Qualidade',
  pip: 'Imagem na imagem',
};

/**
 * Leitor de vídeo (Plyr). O elemento é criado fora do React, porque o Plyr
 * reorganiza o DOM; o React só gere o contentor.
 */
export default function VideoPlayer({ source, onEnded, autoPlay = false, title }) {
  const box = useRef(null);
  const endedRef = useRef(onEnded);
  endedRef.current = onEnded;

  const key = source ? `${source.provider}:${source.src || source.id}` : '';

  useEffect(() => {
    const container = box.current;
    if (!container || !source) return undefined;

    let el;
    if (source.provider === 'html5') {
      el = document.createElement('video');
      el.setAttribute('playsinline', '');
      el.setAttribute('controlsList', 'nodownload');
      el.setAttribute('preload', 'metadata');
      el.oncontextmenu = (e) => e.preventDefault();
      const s = document.createElement('source');
      s.src = source.src;
      el.appendChild(s);
    } else {
      el = document.createElement('div');
      el.dataset.plyrProvider = source.provider;
      el.dataset.plyrEmbedId = source.id;
    }
    container.appendChild(el);

    const player = new Plyr(el, {
      autoplay: autoPlay,
      ratio: '16:9',
      i18n: I18N,
      speed: { selected: 1, options: [0.75, 1, 1.25, 1.5, 1.75, 2] },
      keyboard: { focused: true, global: false },
      youtube: { noCookie: true, rel: 0, modestbranding: 1 },
      title,
      // ícones servidos pelo próprio site (por omissão o Plyr vai buscá-los a cdn.plyr.io)
      iconUrl: `${process.env.PUBLIC_URL || ''}/vendor/plyr.svg`,
    });
    player.on('ended', () => endedRef.current && endedRef.current());

    return () => {
      try {
        player.destroy();
      } catch {
        /* ignorar */
      }
      container.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="video-player" ref={box} />;
}
