import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from '@/pages/public/LandingPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { ApiModeProvider } from '@/context/ApiModeContext';

function renderWithProviders(ui: ReactElement) {
  return render(
    <ApiModeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ApiModeProvider>
  );
}

describe('LandingPage', () => {
  it('renders hero headline and labels sample preview metrics transparently', () => {
    renderWithProviders(<LandingPage />);
    expect(
      screen.getByRole('heading', { name: /Turn Surplus Food Into Someone's Hope\./i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Sample Pilot Preview Metrics/i)).toBeInTheDocument();
  });
});

describe('LoginPage', () => {
  it('validates invalid email and password via Zod before submit', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/Password must be at least 6 characters/i)).toBeInTheDocument();
    });
  });

  it('fills sandbox credentials when Donor quick-fill is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    const donorQuickFill = screen.getByRole('button', { name: /donor@replate\.ai/i });
    await user.click(donorQuickFill);

    expect(screen.getByLabelText(/Work Email/i)).toHaveValue('donor@replate.ai');
  });
});
