const kzFormatter = new Intl.NumberFormat('pt-AO', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 25000 → "25 000 Kz" */
export function formatKz(value) {
  return `${kzFormatter.format(Number(value || 0))} Kz`;
}

export function isFree(course) {
  return Boolean(course?.is_free) || Number(course?.price || 0) <= 0;
}

export function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Converte links do YouTube/Vimeo em URL de incorporação; devolve null para outros links */
export function toEmbedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com')) {
      const id = u.searchParams.get('v') || u.pathname.split('/').pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname === 'youtu.be') {
      return `https://www.youtube-nocookie.com/embed${u.pathname}`;
    }
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });
}
