import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { stubMatchMedia } from '../../test/matchMedia';
import { HeroCarousel } from './HeroCarousel';

// Hidden photos are `aria-hidden`, so `getByRole('img')` only finds the visible one.
function visiblePhoto() {
  return screen.getByRole('img');
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('HeroCarousel', () => {
  it('cambia de foto automáticamente cada 4 segundos y vuelve a la primera', () => {
    render(<HeroCarousel />);
    expect(visiblePhoto()).toHaveAccessibleName('Atleta levantando una barra en peso muerto');

    act(() => vi.advanceTimersByTime(4000));
    expect(visiblePhoto()).toHaveAccessibleName('Atleta haciendo dominadas en la barra');

    act(() => vi.advanceTimersByTime(4000));
    expect(visiblePhoto()).toHaveAccessibleName('Atleta entrenando con una pesa rusa');

    act(() => vi.advanceTimersByTime(4000));
    expect(visiblePhoto()).toHaveAccessibleName('Atleta levantando una barra en peso muerto');
  });

  it('muestra la foto elegida con su punto y le da su tiempo completo', () => {
    render(<HeroCarousel />);
    act(() => vi.advanceTimersByTime(3000));

    fireEvent.click(screen.getByRole('button', { name: 'Ver imagen 3 de 3' }));

    expect(visiblePhoto()).toHaveAccessibleName('Atleta entrenando con una pesa rusa');
    expect(screen.getByRole('button', { name: 'Ver imagen 3 de 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    // The timer restarted with the click: 3 s later the photo has not changed yet.
    act(() => vi.advanceTimersByTime(3000));
    expect(visiblePhoto()).toHaveAccessibleName('Atleta entrenando con una pesa rusa');
  });

  it('no rota sola si el sistema pide reducir el movimiento', () => {
    const restore = stubMatchMedia(true);
    render(<HeroCarousel />);

    act(() => vi.advanceTimersByTime(12000));

    expect(visiblePhoto()).toHaveAccessibleName('Atleta levantando una barra en peso muerto');
    restore();
  });
});
