import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../shared/contexts/AuthContext';
import { renderWithProviders } from '../../test/render';
import LoginPage from './pages/LoginPage';
import * as authService from './services/authService';

vi.mock('./services/authService', () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  logout: vi.fn()
}));

function renderLoginPage() {
  return renderWithProviders(
    <AuthProvider>
      <LoginPage />
    </AuthProvider>,
    { route: '/login' }
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.mocked(authService.getMe).mockRejectedValue(new Error('No active session'));
    vi.mocked(authService.login).mockReset();
  });

  it('should render the username and password fields', () => {
    renderLoginPage();

    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it('should render the Sign In button', () => {
    renderLoginPage();

    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('should show validation errors when submitting with empty fields', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Please enter Username')).toBeInTheDocument();
    expect(await screen.findByText('Please enter Password')).toBeInTheDocument();
  });

  it('should call authService.login with correct credentials when form is submitted', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.login).mockResolvedValue({ user: { id: 1, username: 'admin' } });
    renderLoginPage();

    await user.type(screen.getByLabelText(/username/i), 'admin');
    await user.type(screen.getByLabelText(/password/i), 'admin123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({ username: 'admin', password: 'admin123' });
    });
  });

  it('should show an error notification when login API returns 401', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.login).mockRejectedValue({
      response: { status: 401, data: { message: 'Invalid credentials' } }
    });
    renderLoginPage();

    await user.type(screen.getByLabelText(/username/i), 'admin');
    await user.type(screen.getByLabelText(/password/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Something went wrong')).toBeInTheDocument();
    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();
  });
});
