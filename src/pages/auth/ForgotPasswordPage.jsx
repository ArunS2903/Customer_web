import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, toApiError, unwrap } from '../../lib/api';
import { identifierBody, validateIdentifier } from '../../lib/validators';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/Field';

/**
 * Starting a password reset.
 *
 * The endpoint answers the same way whether or not the account exists, so this
 * page cannot be used to discover customers - and so the copy has to be
 * careful not to promise a code that may never arrive.
 */
export function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const problem = validateIdentifier(identifier);
    if (problem) {
      setError(problem);
      return;
    }

    setError(null);
    setFormError(null);
    setSubmitting(true);

    try {
      const response = await api.post('/auth/forgot-password', identifierBody(identifier));

      navigate('/verify-otp', {
        state: {
          identifier,
          purpose: 'reset_password',
          challenge: unwrap(response),
        },
      });
    } catch (caught) {
      setFormError(toApiError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We will send a one-time code to your mobile number or email address."
      footer={
        <p>
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? <Alert tone="error">{formError.message}</Alert> : null}

        <TextField
          label="Mobile number or email"
          value={identifier}
          onChange={(event) => {
            setIdentifier(event.target.value);
            setError(null);
          }}
          error={error}
          autoComplete="username"
          placeholder="98765 43210"
        />

        <Button type="submit" variant="cta" size="lg" fullWidth loading={submitting} loadingLabel="Sending code">
          Send reset code
        </Button>
      </form>
    </AuthLayout>
  );
}
