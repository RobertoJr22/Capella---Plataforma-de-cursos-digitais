import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('./api/client', () => {
  const api = { get: () => Promise.resolve({ data: { data: [] } }), post: () => Promise.resolve({ data: {} }) };
  return {
    __esModule: true,
    default: api,
    setUnauthorizedHandler: () => {},
    tokenStore: { get: () => null, set: () => {}, clear: () => {} },
    errorMessage: () => 'erro',
    fieldErrors: () => ({}),
  };
});

test('mostra a página inicial da KAPELLA Studio', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Projetos de arquitetura/i);
});
