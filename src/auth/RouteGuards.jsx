import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { FullPageSpinner } from '../components/ui/Spinner';

/**
 * Wraps every page that needs a session. While the provider is still resolving
 * whether this browser is signed in, it renders a splash rather than
 * redirecting - otherwise a reload would bounce a signed-in customer to the
 * sign-in page for a frame before bouncing them back.
 *
 * The attempted path is passed along in router state so the sign-in page can
 * return the customer to where they were going. That matters most in the
 * booking flow: somebody who picks a car before signing in is sent to sign in
 * and then straight back to the confirmation screen, with the draft intact.
 */
export function ProtectedRoute() {
  const { isAuthenticated, initialising } = useAuth();
  const location = useLocation();

  if (initialising) return <FullPageSpinner label="Checking your session" />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}

/**
 * The inverse: keeps a signed-in customer off the sign-in and sign-up pages,
 * so the back button after signing in does not land on a form they no longer
 * need.
 */
export function PublicOnlyRoute() {
  const { isAuthenticated, initialising } = useAuth();
  const location = useLocation();

  if (initialising) return <FullPageSpinner label="Checking your session" />;
  if (isAuthenticated) {
    const returnTo = location.state?.from || '/';
    return <Navigate to={returnTo} replace />;
  }

  return <Outlet />;
}
