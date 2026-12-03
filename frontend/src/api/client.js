import axios from 'axios';

export const API_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';
const TOKEN_KEY = 'capella_token';

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* armazenamento indisponível (modo privado) */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignorar */
    }
  },
};

const api = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Quem quiser reagir a "sessão expirada" (AuthContext) regista-se aqui
let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && tokenStore.get() && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

/** Mensagem legível a partir de um erro da API (nunca mostra detalhes técnicos) */
export function errorMessage(error, fallback = 'Não foi possível concluir o pedido. Tente outra vez.') {
  if (!error?.response) {
    if (error?.code === 'ECONNABORTED') return 'O servidor demorou demasiado a responder. Tente outra vez.';
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return 'Está sem ligação à internet. Verifique a rede e tente outra vez.';
    }
    return 'Não foi possível ligar ao servidor. Verifique a sua ligação e tente outra vez.';
  }

  const { status, data } = error.response;
  const own = typeof data?.message === 'string' ? data.message : '';

  if (status === 429) return own || 'Demasiadas tentativas. Aguarde um minuto e tente outra vez.';
  if (status === 413) return 'O ficheiro é demasiado grande para enviar.';
  if (status >= 500) return own && !/exception|sql|stack|line \d/i.test(own) ? own : 'Ocorreu um erro no servidor. Tente outra vez daqui a pouco.';
  if (own) return own;
  if (status === 401) return 'A sua sessão terminou. Entre outra vez na sua conta.';
  if (status === 403) return 'Não tem permissão para fazer isto.';
  if (status === 404) return 'Não encontrámos o que procura.';
  return fallback;
}

/** Erros de validação do Laravel: { campo: 'mensagem' } */
export function fieldErrors(error) {
  const errors = error?.response?.data?.errors || {};
  return Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
}

export default api;
