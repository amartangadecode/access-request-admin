import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithServices } from '../../../test/fixtures';
import { ProfilePage } from './ProfilePage';

describe('ProfilePage', () => {
  it("shows the signed-in administrator's name and role", () => {
    renderWithServices(<ProfilePage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument();
    expect(screen.getByText('Test Reviewer')).toBeInTheDocument();
    expect(screen.getByText('Access request administrator')).toBeInTheDocument();
  });
});
