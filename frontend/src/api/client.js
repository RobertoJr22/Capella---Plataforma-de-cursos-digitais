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

/** Mensagem legível a partir de um erro da API */
export function errorMessage(error, fallback = 'Ocorreu um erro. Tente novamente.') {
  if (!error?.response) {
    return 'Não foi possível ligar ao servidor. Verifique a sua ligação.';
  }
  if (error.response.status === 429) {
    return 'Demasiadas tentativas. Aguarde um minuto e tente novamente.';
  }
  return error.response.data?.message || fallback;
}

/** Erros de validação do Laravel: { campo: 'mensagem' } */
export function fieldErrors(error) {
  const errors = error?.response?.data?.errors || {};
  return Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
}

export default api;
