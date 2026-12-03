import { describe, expect, it } from 'vitest';
import { buildAdjustmentRequest, buildResolvedRequest } from '../../../test/fixtures/adjustments';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { AdjustmentResultDetail } from './AdjustmentResultDetail';

describe('AdjustmentResultDetail', () => {
  it('shows the resulting routine, the description and who answered when', () => {
    renderWithProviders(<AdjustmentResultDetail request={buildResolvedRequest()} />);

    expect(screen.getByText('Hipertrofia tren superior (ajustada)')).toBeInTheDocument();
    expect(screen.getByText('Se quitan los fondos.')).toBeInTheDocument();
    // The date stays on the day the backend sent, whatever the time zone.
    expect(screen.getByText(/^Respondida por Marcos García el 30 nov/)).toBeInTheDocument();
  });

  it('says an open request is waiting for the trainer', () => {
    renderWithProviders(
      <AdjustmentResultDetail request={buildAdjustmentRequest({ status: 'IN_PROGRESS' })} />,
    );

    expect(screen.getByText('En espera de la respuesta del entrenador.')).toBeInTheDocument();
  });

  it('says a cancelled request has no result', () => {
    renderWithProviders(
      <AdjustmentResultDetail request={buildAdjustmentRequest({ status: 'CANCELLED' })} />,
    );

    expect(screen.getByText('La solicitud se canceló.')).toBeInTheDocument();
  });
});
