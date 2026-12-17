import { useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api, toApiError, unwrap } from '../../lib/api';
import { identifierBody, normalizePhone, validateOtp } from '../../lib/validators';
import { formatCountdown } from '../../lib/format';
import { useAuth } from '../../auth/AuthContext';
import { useServerConfig } from '../../config/ServerConfigContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { OtpInput } from '../../components/OtpInput';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';

/**
 * Entering the one-time code.
 *
 * One page for every purpose, because the shape is identical and only what
 * happens after verification differs:
 *
 *   - `login`    - verifying signs the customer straight in.
 *   - `register` - verifying returns a `verificationToken`, which is then
 *                  presented to `POST /auth/register` to create the account.
 *   - `reset_password` - the token is carried to the reset page.
 *   - `verify_phone` / `verify_email` - the token is handed back to the page
 *                  that asked for it (the profile editor), which presents it
 *                  to `PUT /customers/me`. This page deliberately does not
 *                  make that call itself: the pending change belongs to the
 *                  form the customer filled in, and a token this page spent on
 *                  its own guess would be gone.
 *
 * It needs router state from the previous step and redirects on its own when
 * that is absent, so it cannot be entered halfway through.
 *
 * **Where the code went is not where it was addressed.** The deployment can
 * route a code requested for a mobile number to the email registered against
 * it, so `deliveryChannel` and `deliveredTo` are shown rather than
 * `maskedDestination` alone - otherwise somebody who typed a phone number is
 * left waiting for a text that is never coming.
 *
 * `devOtp` is shown when the backend is running on a mocked delivery provider,
 * which returns the code in the response outside production. That is the
 * documented development affordance; it is absent in production because the
 * server does not send it.
 */
export function VerifyOtpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { adoptSession } = useAuth();
  const { otpLength, otpResendCooldownSeconds } = useServerConfig();

  const { identifier, purpose, challenge, registration, profileUpdate, returnTo } =
    location.state || {};

  const codeLength = challenge?.length || otpLength || 6;

  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const [delivery, setDelivery] = useState(() => toDelivery(challenge));
  const [resendIn, setResendIn] = useState(
    () => challenge?.resendInSeconds ?? otpResendCooldownSeconds
  );
  const [expiresIn, setExpiresIn] = useState(() => challenge?.expiresInSeconds ?? 0);

  /**
   * One timer drives both countdowns. Two intervals would drift against each
   * other and, more to the point, double the renders on a page whose only job
   * is to accept six digits.
   */
  const hasCountdown = resendIn > 0 || expiresIn > 0;
  useEffect(() => {
    if (!hasCountdown) return undefined;
    const timer = setInterval(() => {
      setResendIn((current) => Math.max(0, current - 1));
      setExpiresIn((current) => Math.max(0, current - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [hasCountdown]);

  /**
   * What this screen says it did. Computed before the guard below, because a
   * hook must not sit after a conditional return.
   */
  const subtitle = useMemo(() => {
    if (delivery.deliveredTo && delivery.channel) {
      return `We ${
        delivery.channel === 'email' ? 'emailed' : 'sent'
      } a ${codeLength}-digit code to ${delivery.deliveredTo}.`;
    }
    if (delivery.maskedDestination) return `We sent a code to ${delivery.maskedDestination}.`;
    return `We sent a code to ${identifier || 'you'}.`;
  }, [delivery, codeLength, identifier]);

  if (!identifier || !purpose) return <Navigate to="/login" replace />;

  const isExpired = expiresIn <= 0 && Boolean(challenge?.expiresInSeconds);

  async function handleVerify(submittedCode = code) {
    const problem = validateOtp(submittedCode, codeLength);
    if (problem) {
      setError(problem);
      return;
    }

    setError(null);
    setFormError(null);
    setSubmitting(true);

    try {
      const response = await api.post('/auth/verify-otp', {
        ...identifierBody(identifier),
        purpose,
        otp: submittedCode.trim(),
        platform: 'web',
      });
      const data = unwrap(response);

      // purpose=login returns a full session; everything else returns a token.
      if (purpose === 'login') {
        adoptSession(data);
        navigate(returnTo || '/', { replace: true });
        return;
      }

      if (purpose === 'register') {
        const created = await api.post('/auth/register', {
          fullName: registration.fullName,
          phone: normalizePhone(identifier),
          ...(registration.email ? { email: registration.email } : {}),
          ...(registration.password
            ? { password: registration.password, confirmPassword: registration.password }
            : {}),
          verificationToken: data.verificationToken,
          platform: 'web',
        });
        adoptSession(unwrap(created));
        navigate(returnTo || '/', { replace: true });
        return;
      }

      if (purpose === 'verify_phone' || purpose === 'verify_email') {
        // Hand the token back to the page that asked, with the change it was
        // asked to authorise.
        navigate(returnTo || '/profile/edit', {
          replace: true,
          state: { verificationToken: data.verificationToken, profileUpdate, purpose },
        });
        return;
      }

      // reset_password: the token authorises the new password.
      navigate('/reset-password', {
        replace: true,
        state: { identifier, verificationToken: data.verificationToken, returnTo },
      });
    } catch (caught) {
      const normalised = toApiError(caught);
      if (normalised.fields?.otp) setError(normalised.fields.otp);
      else setFormError(normalised);

      // The server may tell us how long to wait before another attempt.
      const retryAfter = Number(normalised.details?.retryAfterSeconds);
      if (Number.isFinite(retryAfter) && retryAfter > 0) setResendIn(retryAfter);

      setCode('');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setResending(true);
    setFormError(null);
    setError(null);

    try {
      const response = await api.post('/auth/send-otp', {
        ...identifierBody(identifier),
        purpose,
        // Only `register` carries an address with it; for every other purpose
        // the server reads it from the account and ignores ours.
        ...(purpose === 'register' && registration?.email ? { email: registration.email } : {}),
      });
      const fresh = unwrap(response);

      setDelivery(toDelivery(fresh));
      setResendIn(fresh.resendInSeconds ?? otpResendCooldownSeconds);
      setExpiresIn(fresh.expiresInSeconds ?? 0);
      setCode('');
    } catch (caught) {
      const normalised = toApiError(caught);
      setFormError(normalised);

      const retryAfter = Number(normalised.details?.retryAfterSeconds);
      if (Number.isFinite(retryAfter) && retryAfter > 0) setResendIn(retryAfter);
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      title="Enter your code"
      subtitle={subtitle}
      footer={
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
        >
          {purpose === 'verify_phone' || purpose === 'verify_email'
            ? 'Back without changing it'
            : 'Use a different number'}
        </button>
      }
    >
      <div className="space-y-4">
        {formError ? <Alert tone="error">{formError.message}</Alert> : null}

        {/*
          Delivery that does not match what was typed is called out, because
          that mismatch is the single most confusing thing about this screen.
        */}
        {delivery.channel && delivery.channel !== 'sms' && !identifier.includes('@') ? (
          <Alert tone="info">
            This code was sent by {delivery.channel === 'email' ? 'email' : delivery.channel}, not
            by text{delivery.deliveredTo ? ` - check ${delivery.deliveredTo}` : ''}.
          </Alert>
        ) : null}

        {delivery.devOtp ? (
          <Alert tone="info" title="Development mode">
            No message was sent because the server is using a mock provider. Your
            code is <span className="font-mono font-bold">{delivery.devOtp}</span>.
          </Alert>
        ) : null}

        {isExpired ? (
          <Alert tone="warning">
            That code has expired. Ask for a new one below.
          </Alert>
        ) : null}

        <OtpInput
          value={code}
          onChange={(next) => {
            setCode(next);
            setError(null);
          }}
          onComplete={(complete) => handleVerify(complete)}
          length={codeLength}
          disabled={submitting}
          error={Boolean(error)}
        />

        {error ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}

        {!isExpired && expiresIn > 0 ? (
          <p className="text-center text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
            This code expires in {formatCountdown(expiresIn)}.
          </p>
        ) : null}

        <Button
          variant="cta"
          size="lg"
          fullWidth
          loading={submitting}
          loadingLabel="Verifying"
          onClick={() => handleVerify()}
        >
          Verify
        </Button>

        <Button
          variant="ghost"
          fullWidth
          disabled={resendIn > 0 || submitting}
          loading={resending}
          loadingLabel="Sending"
          onClick={handleResend}
        >
          {resendIn > 0 ? `Resend in ${formatCountdown(resendIn)}` : 'Resend code'}
        </Button>
      </div>
    </AuthLayout>
  );
}

/** The parts of a challenge this page shows, from either a send or a resend. */
function toDelivery(challenge) {
  return {
    channel: challenge?.deliveryChannel || null,
    deliveredTo: challenge?.deliveredTo || null,
    maskedDestination: challenge?.maskedDestination || null,
    devOtp: challenge?.devOtp || null,
  };
}
