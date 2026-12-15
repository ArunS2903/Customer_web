import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api, toApiError, unwrap } from '../../lib/api';
import { identifierBody, validateConfirmPassword, validatePassword } from '../../lib/validators';
import { useAuth } from '../../auth/AuthContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { PasswordField } from '../../components/ui/Field';

/**
 * Choosing a new password.
 *
 * Needs the `verificationToken` from the verified reset code, which arrives in
 * router state - so this page redirects when entered directly rather than
 * offering a form that cannot work.
 *
 * Completing a reset signs the customer in on this browser and revokes every
 * other session, which is the point: if somebody else had the old password,
 * their session ends here.
 */
export function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { adoptSession } = useAuth();

  const { identifier, verificationToken, returnTo } = location.state || {};

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (!identifier || !verificationToken) return <Navigate to="/forgot-password" replace />;

  async function handleSubmit(event) {
    event.preventDefault();

    const next = {
      password: validatePassword(password),
      confirm: validateConfirmPassword(confirm, password),
    };
    setErrors(next);
    if (next.password || next.confirm) return;

    setFormError(null);
    setSubmitting(true);

    try {
      const response = await api.post('/auth/reset-password', {
        ...identifierBody(identifier),
        verificationToken,
        password,
        confirmPassword: password,
        platform: 'web',
      });

      adoptSession(unwrap(response));
      navigate(returnTo || '/', { replace: true });
    } catch (caught) {
      const normalised = toApiError(caught);
      setErrors(normalised.fields || {});
      setFormError(normalised);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="You will be signed in here, and signed out everywhere else."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? <Alert tone="error">{formError.message}</Alert> : null}

        <PasswordField
          label="New password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors((current) => ({ ...current, password: null }));
          }}
          error={errors.password}
          autoComplete="new-password"
          description="At least 8 characters, with a letter and a number."
        />

        <PasswordField
          label="Confirm new password"
          value={confirm}
          onChange={(event) => {
            setConfirm(event.target.value);
            setErrors((current) => ({ ...current, confirm: null }));
          }}
          error={errors.confirm || errors.confirmPassword}
          autoComplete="new-password"
        />

        <Button type="submit" variant="cta" size="lg" fullWidth loading={submitting} loadingLabel="Saving">
          Set new password
        </Button>
      </form>
    </AuthLayout>
  );
}
