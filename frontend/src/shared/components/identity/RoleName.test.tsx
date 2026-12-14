import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RoleName } from './RoleName';

describe('RoleName', () => {
  it.each([
    ['client', 'Cliente'],
    ['trainer', 'Jefe de sala'],
    ['administrator', 'Administrador'],
  ] as const)('writes the %s role name with its role color class', (role, name) => {
    render(<RoleName role={role} name={name} className="small" />);

    const text = screen.getByText(name);
    expect(text).toHaveClass('roleName', role, 'small');
  });
});
