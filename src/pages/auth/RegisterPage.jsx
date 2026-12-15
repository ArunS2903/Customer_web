import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, toApiError, unwrap } from '../../lib/api';
import {
  normalizePhone,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../../lib/validators';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { PasswordField, TextField } from '../../components/ui/Field';

/**
 * Creating an account.
 *
 * A mobile number has to be verified before the account exists: this form
 * sends a `register` OTP and hands the details to the OTP page, which verifies
 * the code and then calls `POST /auth/register` with the `verificationToken`
 * the server issued. Registering without that token is refused server-side, so
 * the two steps cannot be short-circuited.
 *
 * The password is never carried further than the next page's router state, and
 * is never stored.
 */
export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from || '/';

  const [form, setForm] = useState({ fullName: '', phone: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: null }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const next = {
      fullName: validateFullName(form.fullName),
      phone: validatePhone(form.phone),
      // Optional, but it is where a password reset code can be sent, so it is
      // worth asking for while we have their attention.
      email: validateEmail(form.email, { optional: true }),
      password: validatePassword(form.password),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setFormError(null);
    setSubmitting(true);

    try {
      const response = await api.post('/auth/send-otp', {
        phone: normalizePhone(form.phone),
        purpose: 'register',
        ...(form.email.trim() ? { email: form.email.trim().toLowerCase() } : {}),
      });

      navigate('/verify-otp', {
        state: {
          identifier: form.phone,
          purpose: 'register',
          challenge: unwrap(response),
          registration: {
            fullName: form.fullName.trim(),
            email: form.email.trim().toLowerCase() || undefined,
            password: form.password,
          },
          returnTo,
        },
      });
    } catch (error) {
      const normalised = toApiError(error);
      setErrors(normalised.fields || {});
      setFormError(normalised);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create an account"
      subtitle="We need a mobile number so we can text you your driver's details."
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? <Alert tone="error">{formError.message}</Alert> : null}

        <TextField
          label="Full name"
          value={form.fullName}
          onChange={(event) => update('fullName', event.target.value)}
          error={errors.fullName}
          autoComplete="name"
          autoCapitalize="words"
        />

        <TextField
          label="Mobile number"
          value={form.phone}
          onChange={(event) => update('phone', event.target.value)}
          error={errors.phone}
          autoComplete="tel"
          inputMode="tel"
          placeholder="98765 43210"
          description="We will text a verification code to this number."
        />

        <TextField
          label="Email address"
          hint="Optional"
          type="email"
          value={form.email}
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
          autoComplete="email"
          inputMode="email"
          description="Lets you sign in by email and reset your password."
        />

        <PasswordField
          label="Password"
          value={form.password}
          onChange={(event) => update('password', event.target.value)}
          error={errors.password}
          autoComplete="new-password"
          description="At least 8 characters, with a letter and a number."
        />

        <Button type="submit" variant="cta" size="lg" fullWidth loading={submitting} loadingLabel="Sending code">
          Send verification code
        </Button>
      </form>
    </AuthLayout>
  );
}
