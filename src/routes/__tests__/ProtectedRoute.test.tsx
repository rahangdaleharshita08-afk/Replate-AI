import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { AuthProvider } from '@/context/AuthContext';
import { storage } from '@/utils/storage';

describe('ProtectedRoute role enforcement', () => {
  beforeEach(() => {
    storage.clearSession();
  });

  it('redirects unauthenticated users to login', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/donor']}>
          <Routes>
            <Route path="/login" element={<div>Login Screen</div>} />
            <Route element={<ProtectedRoute allowedRoles={['donor']} />}>
              <Route path="/donor" element={<div>Donor Secret</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('Login Screen')).toBeInTheDocument();
  });

  it('redirects a donor trying to access admin route to unauthorized', async () => {
    storage.setTokens({
      accessToken: 'test-token',
      expiresAt: Date.now() + 600_000,
      tokenType: 'Bearer',
    });
    storage.setUser({
      id: 'usr-1',
      name: 'Donor User',
      email: 'donor@replate.ai',
      role: 'donor',
      phone: '1234567',
      address: '100 Main St',
      city: 'SF',
      verificationStatus: 'verified',
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/unauthorized" element={<div>Access Restricted</div>} />
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<div>Admin Console</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('Access Restricted')).toBeInTheDocument();
  });
});
