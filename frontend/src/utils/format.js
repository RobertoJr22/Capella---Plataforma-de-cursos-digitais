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

/** "há 5 min", "há 2 dias"… */
export function timeAgo(value) {
  if (!value) return '';
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  if (diff < 60) return 'agora mesmo';
  const units = [
    [60, 'min', 'min'],
    [24, 'h', 'h'],
    [7, 'dia', 'dias'],
    [4.35, 'semana', 'semanas'],
    [12, 'mês', 'meses'],
    [Infinity, 'ano', 'anos'],
  ];
  let n = diff / 60;
  for (const [step, one, many] of units) {
    if (n < step) {
      const v = Math.floor(n);
      return `há ${v} ${v === 1 ? one : many}`;
    }
    n /= step;
  }
  return formatDate(value);
}

export function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ORDER_STATUS = {
  awaiting_payment: { label: 'Aguarda pagamento', tone: 'warning' },
  under_review: { label: 'Em verificação', tone: 'info' },
  paid: { label: 'Pago', tone: 'success' },
  rejected: { label: 'Comprovativo rejeitado', tone: 'danger' },
  canceled: { label: 'Cancelada', tone: 'neutral' },
};

export const PAYMENT_METHOD = {
  bank_transfer: 'Transferência bancária',
  multicaixa_express: 'Multicaixa Express',
  paypay: 'PayPay',
};

/** Descarrega um ficheiro protegido (com token) e abre-o num separador */
export async function openProtectedFile(api, url, filename) {
  const { data, headers } = await api.get(url, { responseType: 'blob' });
  const blobUrl = URL.createObjectURL(new Blob([data], { type: headers['content-type'] }));
  if (filename) {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    a.click();
  } else {
    window.open(blobUrl, '_blank', 'noopener');
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}

/** Primeiro nome para saudações, ignorando títulos como «Arq.», «Eng.» ou «Dr.». */
export function firstName(name = '') {
  const parts = name.trim().split(/\s+/);
  return parts.find((p) => !p.endsWith('.')) || parts[0] || '';
}
