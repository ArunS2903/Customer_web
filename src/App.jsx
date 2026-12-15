import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute, PublicOnlyRoute } from './auth/RouteGuards';
import { BookingDraftProvider } from './booking/BookingDraftContext';
import { ServerConfigProvider } from './config/ServerConfigContext';
import { NotificationsProvider } from './notifications/NotificationsContext';
import { SocketProvider } from './realtime/SocketContext';
import { ThemeProvider } from './theme/ThemeContext';
import { SiteShell } from './components/layout/SiteShell';

import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { VerifyOtpPage } from './pages/auth/VerifyOtpPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

import { HomePage } from './pages/HomePage';
import { VehiclesPage } from './pages/VehiclesPage';
import { VehicleDetailsPage } from './pages/VehicleDetailsPage';
import { ConfirmBookingPage } from './pages/ConfirmBookingPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { BookingDetailsPage } from './pages/BookingDetailsPage';
import { BookingVehiclePage } from './pages/BookingVehiclePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SupportPage } from './pages/SupportPage';
import { NotFoundPage } from './pages/NotFoundPage';

import { ProfilePage } from './pages/profile/ProfilePage';
import { EditProfilePage } from './pages/profile/EditProfilePage';
import { ChangePasswordPage } from './pages/profile/ChangePasswordPage';
import { SavedAddressesPage } from './pages/profile/SavedAddressesPage';
import { NotificationSettingsPage } from './pages/profile/NotificationSettingsPage';
import { DeleteAccountPage } from './pages/profile/DeleteAccountPage';

/**
 * The providers, and the router.
 *
 * ### Provider order
 *
 * It is not arbitrary - each one depends on the one outside it:
 *
 * ```
 * ThemeProvider          no dependencies; set first so nothing flashes light
 *  BrowserRouter         everything below navigates
 *   AuthProvider         owns the session
 *    ServerConfigProvider  what this deployment can do
 *     SocketProvider     needs a session to open a socket at all
 *      NotificationsProvider  needs the socket to hear about new ones
 *       BookingDraftProvider  survives every navigation inside the flow
 * ```
 *
 * ### Route groups
 *
 *   - `PublicOnlyRoute`: the auth forms. A signed-in customer is bounced home,
 *     so the back button after signing in does not land on a form they no
 *     longer need.
 *   - Open pages inside the shell: the booking card, the fleet and support.
 *     Browsing and pricing a vehicle needs no account; only `POST /bookings`
 *     does, and the API enforces that.
 *   - `ProtectedRoute`: confirming a booking, reading one, the notification
 *     feed and the whole account section. Somebody who reaches the
 *     confirmation screen without a session is sent to sign in with the path
 *     in router state, and comes straight back to it - the draft, including
 *     its idempotency key, survives in sessionStorage.
 *
 * `/verify-otp` and `/reset-password` need router state from the previous step
 * and each redirects on its own when it is absent, so neither can be entered
 * halfway through.
 */
export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <ServerConfigProvider>
            <SocketProvider>
              <NotificationsProvider>
                <BookingDraftProvider>
                  <Routes>
                    <Route element={<PublicOnlyRoute />}>
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    </Route>

                    {/*
                      Outside PublicOnlyRoute: a signed-in customer may
                      legitimately verify a code - an OTP sign-in that completes
                      after the session resolves, or a change of mobile number
                      from the profile editor - and being bounced home
                      mid-verification would lose it.
                    */}
                    <Route path="/verify-otp" element={<VerifyOtpPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />

                    <Route element={<SiteShell />}>
                      <Route index element={<HomePage />} />
                      <Route path="vehicles" element={<VehiclesPage />} />
                      <Route path="vehicles/:vehicleId" element={<VehicleDetailsPage />} />
                      <Route path="support" element={<SupportPage />} />

                      <Route element={<ProtectedRoute />}>
                        <Route path="confirm" element={<ConfirmBookingPage />} />
                        <Route path="bookings" element={<MyBookingsPage />} />
                        <Route path="bookings/:bookingId" element={<BookingDetailsPage />} />
                        <Route
                          path="bookings/:bookingId/vehicle"
                          element={<BookingVehiclePage />}
                        />
                        <Route path="notifications" element={<NotificationsPage />} />

                        <Route path="profile" element={<ProfilePage />} />
                        <Route path="profile/edit" element={<EditProfilePage />} />
                        <Route path="profile/change-password" element={<ChangePasswordPage />} />
                        <Route path="profile/addresses" element={<SavedAddressesPage />} />
                        <Route
                          path="profile/notifications"
                          element={<NotificationSettingsPage />}
                        />
                        <Route path="profile/delete-account" element={<DeleteAccountPage />} />
                      </Route>

                      <Route path="*" element={<NotFoundPage />} />
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </BookingDraftProvider>
              </NotificationsProvider>
            </SocketProvider>
          </ServerConfigProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
