import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { PermissionChips } from './PermissionChips';

describe('PermissionChips', () => {
  it.each([
    ['generate', ['Generar']],
    ['validate', ['Validar']],
    ['both', ['Generar', 'Validar']],
  ] as const)('shows only the operations %s allows', (scope, labels) => {
    renderWithProviders(<PermissionChips scope={scope} />);

    expect(screen.getByRole('list', { name: 'Permisos' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(labels);
  });
});
