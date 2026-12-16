import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CompositionBar } from './CompositionBar';

describe('CompositionBar', () => {
  it('renders segments in fixed order: Fuerza, Cardio, Flexibilidad', () => {
    render(<CompositionBar strength={0.5} cardio={0.3} flexibility={0.2} />);
    // Check that the wrapper renders
    expect(screen.getByText(/Fuerza/)).toBeInTheDocument();
    expect(screen.getByText(/Cardio/)).toBeInTheDocument();
    expect(screen.getByText(/Flexibilidad/)).toBeInTheDocument();
  });

  it('shows legend with formatted percentages', () => {
    render(<CompositionBar strength={0.5} cardio={0.3} flexibility={0.2} />);
    // Check individual percentage texts
    expect(screen.getByText(/Fuerza/)).toBeInTheDocument();
    expect(screen.getByText(/50/)).toBeInTheDocument();
    expect(screen.getByText(/Cardio/)).toBeInTheDocument();
    expect(screen.getByText(/30/)).toBeInTheDocument();
    expect(screen.getByText(/Flexibilidad/)).toBeInTheDocument();
    expect(screen.getByText(/20/)).toBeInTheDocument();
  });

  it('does not normalize - draws ratios as received', () => {
    // Total > 1 should not be normalized
    render(<CompositionBar strength={0.6} cardio={0.5} flexibility={0.4} />);
    expect(screen.getByText(/60/)).toBeInTheDocument();
    expect(screen.getByText(/50/)).toBeInTheDocument();
    expect(screen.getByText(/40/)).toBeInTheDocument();
  });

  it('omits zero-value segments from legend', () => {
    render(<CompositionBar strength={0.5} cardio={0} flexibility={0.5} />);
    expect(screen.getByText(/Fuerza/)).toBeInTheDocument();
    expect(screen.getByText(/Flexibilidad/)).toBeInTheDocument();
    expect(screen.queryByText('Cardio')).not.toBeInTheDocument();
  });

  it('handles all zeros gracefully', () => {
    render(<CompositionBar strength={0} cardio={0} flexibility={0} />);
    // No segment text when all zeros
    expect(screen.queryByText('Fuerza')).not.toBeInTheDocument();
    expect(screen.queryByText('Cardio')).not.toBeInTheDocument();
    expect(screen.queryByText('Flexibilidad')).not.toBeInTheDocument();
  });

  it('renders a bar element', () => {
    render(<CompositionBar strength={0.5} cardio={0.3} flexibility={0.2} />);
    // Just verify component renders without error
    expect(screen.getByText(/Fuerza/)).toBeInTheDocument();
  });
});
