import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import App from './App';

afterEach(() => vi.useRealTimers());

const advance = (ms) => act(() => vi.advanceTimersByTime(ms));

test('abertura, partida completa e fim de jogo', () => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0); // sequência: lâmpada 1, lâmpada 1
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: /JOGAR/ }));
  advance(3700);
  fireEvent.click(screen.getByRole('button', { name: 'Cordinha do interruptor' }), { detail: 0 });
  expect(screen.getByText('Observe as luzes')).toBeInTheDocument();
  for (let i = 0; i < 12; i++) advance(500);
  expect(screen.getByText('Sua vez')).toBeInTheDocument();

  const lamp = (n) => screen.getByRole('button', { name: `Lâmpada ${n}` });
  fireEvent.click(lamp(1), { detail: 0 });
  fireEvent.click(lamp(1), { detail: 0 });
  expect(screen.getByTestId('score')).toHaveTextContent('20');

  for (let i = 0; i < 20; i++) advance(500);
  fireEvent.click(lamp(2), { detail: 0 });
  advance(1500);
  fireEvent.click(screen.getByRole('button', { name: 'Recomeçar' }));
  expect(screen.getByText('Puxe para iniciar!')).toBeInTheDocument();
  expect(screen.getByTestId('score')).toHaveTextContent('0');
});
