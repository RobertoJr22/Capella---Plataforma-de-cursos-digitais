import { render, screen } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary';

function Broken() {
  throw new Error('falha de teste');
}

test('mostra uma mensagem em vez de deixar o ecrã em branco', () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  render(
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Algo correu mal nesta página');
  expect(screen.getByRole('button', { name: /Tentar outra vez/ })).toBeInTheDocument();
  expect(screen.queryByText('falha de teste')).not.toBeInTheDocument();
  spy.mockRestore();
});

test('sem erros mostra o conteúdo normal', () => {
  render(
    <ErrorBoundary>
      <p>Conteúdo</p>
    </ErrorBoundary>
  );
  expect(screen.getByText('Conteúdo')).toBeInTheDocument();
});
