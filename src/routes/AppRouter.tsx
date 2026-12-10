import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { LandingPage } from '@/pages/public/LandingPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { NotFoundPage, UnauthorizedPage } from '@/pages/public/FallbackPages';
import { DonorDashboardPage } from '@/pages/donor/DonorDashboardPage';
import { AddDonationPage } from '@/pages/donor/AddDonationPage';
import { DonationDetailsPage } from '@/pages/donor/DonationDetailsPage';
import { NgoDashboardPage } from '@/pages/ngo/NgoDashboardPage';
import { VolunteerDashboardPage } from '@/pages/volunteer/VolunteerDashboardPage';
import { VolunteerPickupPage } from '@/pages/volunteer/VolunteerPickupPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { NgoMatchingPage } from '@/pages/shared/NgoMatchingPage';
import { FoodSafetyPage } from '@/pages/shared/FoodSafetyPage';
import { MlPredictionPage } from '@/pages/shared/MlPredictionPage';
import { AnalyticsPage } from '@/pages/shared/AnalyticsPage';
import { AssistantPage } from '@/pages/shared/AssistantPage';
import { ProfilePage } from '@/pages/account/ProfilePage';
import { NotificationsPage } from '@/pages/account/NotificationsPage';
import { SettingsPage } from '@/pages/account/SettingsPage';

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Donor Role Routes */}
        <Route element={<ProtectedRoute allowedRoles={['donor']} />}>
          <Route path="/donor" element={<DonorDashboardPage />} />
          <Route path="/donor/donations/new" element={<AddDonationPage />} />
        </Route>

        {/* NGO Role Routes */}
        <Route element={<ProtectedRoute allowedRoles={['ngo']} />}>
          <Route path="/ngo" element={<NgoDashboardPage />} />
        </Route>

        {/* Volunteer Role Routes */}
        <Route element={<ProtectedRoute allowedRoles={['volunteer']} />}>
          <Route path="/volunteer" element={<VolunteerDashboardPage />} />
          <Route path="/volunteer/pickups/:id" element={<VolunteerPickupPage />} />
        </Route>

        {/* Admin Role Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>

        {/* Multi-role Shared Routes */}
        <Route element={<ProtectedRoute allowedRoles={['donor', 'ngo', 'admin']} />}>
          <Route path="/matching" element={<NgoMatchingPage />} />
          <Route path="/predictions" element={<MlPredictionPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
        </Route>

        {/* All Authenticated Roles */}
        <Route element={<ProtectedRoute allowedRoles={['donor', 'ngo', 'volunteer', 'admin']} />}>
          <Route path="/donations/:id" element={<DonationDetailsPage />} />
          <Route path="/safety" element={<FoodSafetyPage />} />
          <Route path="/safety/:donationId" element={<FoodSafetyPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
};
