import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmModal } from './ConfirmModal';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

function renderWithProviders(ui: ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe('ConfirmModal', () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    title: 'Eliminar elemento',
    messageBefore: '¿Seguro que deseas eliminar ',
    itemName: 'Test Item',
    messageAfter: '? Esta acción no se puede deshacer.',
    onConfirm: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the modal with title and message', () => {
    renderWithProviders(<ConfirmModal {...defaultProps} />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Eliminar elemento')).toBeInTheDocument();
    // Text is split across elements (before + strong + after), so use a flexible matcher
    expect(
      screen.getByText((content) => content.includes('¿Seguro que deseas eliminar')),
    ).toBeInTheDocument();
    expect(screen.getByText('Test Item')).toBeInTheDocument();
    expect(
      screen.getByText((content) => content.includes('Esta acción no se puede deshacer')),
    ).toBeInTheDocument();
  });

  it('renders cancel and confirm buttons with default labels', () => {
    renderWithProviders(<ConfirmModal {...defaultProps} />);

    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeInTheDocument();
  });

  it('calls onClose when cancel button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ConfirmModal {...defaultProps} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
    expect(defaultProps.onConfirm).not.toHaveBeenCalled();
  });

  it('calls onConfirm when confirm button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ConfirmModal {...defaultProps} />);

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(defaultProps.onConfirm).toHaveBeenCalledTimes(1);
    expect(defaultProps.onClose).not.toHaveBeenCalled();
  });

  it('calls onClose when Escape key is pressed', async () => {
    renderWithProviders(<ConfirmModal {...defaultProps} />);

    // The native <dialog> emits a "cancel" event on Escape, not keydown
    fireEvent(screen.getByRole('dialog'), new Event('cancel'));

    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('shows loading state on confirm button when isLoading is true', () => {
    renderWithProviders(<ConfirmModal {...defaultProps} isLoading={true} />);

    const confirmButton = screen.getByRole('button', { name: 'Eliminar' });
    expect(confirmButton).toBeDisabled();
    expect(confirmButton).toHaveAttribute('aria-busy', 'true');
  });

  it('uses custom confirm and cancel labels when provided', () => {
    renderWithProviders(
      <ConfirmModal {...defaultProps} confirmLabel="Desactivar" cancelLabel="Volver" />,
    );

    expect(screen.getByRole('button', { name: 'Volver' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Desactivar' })).toBeInTheDocument();
  });

  it('uses primary tone when confirmTone is primary', () => {
    renderWithProviders(<ConfirmModal {...defaultProps} confirmTone="primary" />);

    const confirmButton = screen.getByRole('button', { name: 'Eliminar' });
    // When confirmTone is primary, the danger class should not be applied
    expect(confirmButton).not.toHaveClass('danger');
  });

  it('applies danger styling when confirmTone is danger', () => {
    renderWithProviders(<ConfirmModal {...defaultProps} confirmTone="danger" />);

    const confirmButton = screen.getByRole('button', { name: 'Eliminar' });
    expect(confirmButton).toHaveClass('danger');
  });

  it('does not render when isOpen is false', () => {
    const { queryByRole } = renderWithProviders(<ConfirmModal {...defaultProps} isOpen={false} />);

    expect(queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders itemName in bold', () => {
    renderWithProviders(<ConfirmModal {...defaultProps} />);

    const strong = screen.getByText('Test Item').closest('strong');
    expect(strong).toBeInTheDocument();
  });
});
