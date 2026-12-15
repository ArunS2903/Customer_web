import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, toApiError, unwrap } from '../../lib/api';
import {
  identifierBody,
  looksLikeEmail,
  validateIdentifier,
  validateOtp,
  validatePasswordPresent,
} from '../../lib/validators';
import { formatCountdown } from '../../lib/format';
import { useAuth } from '../../auth/AuthContext';
import { useServerConfig } from '../../config/ServerConfigContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { OtpInput } from '../../components/OtpInput';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { PasswordField, TextField } from '../../components/ui/Field';

/**
 * Signing in.
 *
 * Two tabs, exactly as the app's login screen has them, because they are two
 * different things a customer may have: a password, or access to the phone or
 * inbox registered against the account.
 *
 *  - **Password.** One field takes a mobile number *or* an email address and
 *    the request body is built from whichever it looks like, so a customer
 *    does not have to remember which they signed up with. A wrong password is
 *    shown against the password field rather than as a banner - it is a
 *    problem with that field, and a banner leaves the cursor sitting in a box
 *    that looks fine.
 *
 *  - **One-time code.** Requested and entered *on this page*, as the app's
 *    manual panel does, rather than on a separate screen. Verifying a `login`
 *    code signs the customer straight in; there is no second step to send them
 *    to, so sending them to one would be a navigation for its own sake.
 *
 * Where the code is delivered is not where it was addressed: the deployment
 * can route a code requested for a mobile number to the email registered
 * against it, so the panel reports `deliveryChannel` and `deliveredTo` rather
 * than telling somebody to wait for a text that is never coming.
 *
 * After signing in they are returned to wherever they were going, which in the
 * booking flow is the confirmation screen they were sent away from.
 */
export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, adoptSession } = useAuth();
  const { otpLength, otpResendCooldownSeconds } = useServerConfig();

  const returnTo = location.state?.from || '/';

  const [mode, setMode] = useState('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // --- The one-time code panel ---------------------------------------------
  const [challenge, setChallenge] = useState(null);
  const [sendingCode, setSendingCode] = useState(false);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [expiresIn, setExpiresIn] = useState(0);

  const codeLength = challenge?.length || otpLength || 6;

  /** One timer for both countdowns - see the note in VerifyOtpPage. */
  const ticking = resendIn > 0 || expiresIn > 0;
  useEffect(() => {
    if (!ticking) return undefined;
    const timer = setInterval(() => {
      setResendIn((current) => Math.max(0, current - 1));
      setExpiresIn((current) => Math.max(0, current - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [ticking]);

  // Switching tabs retires the panel: a code requested for one identifier must
  // not be left on screen while a different one is typed.
  const identifierRef = useRef(identifier);
  useEffect(() => {
    if (identifierRef.current !== identifier) {
      identifierRef.current = identifier;
      setChallenge(null);
      setCode('');
    }
  }, [identifier]);

  async function handlePasswordSubmit(event) {
    event.preventDefault();

    // Enter in the identifier field while the code tab is open should do what
    // that tab does, not complain about a password nobody was asked for.
    if (mode === 'code') {
      if (challenge) handleVerifyCode();
      else handleSendCode();
      return;
    }

    const next = {
      identifier: validateIdentifier(identifier),
      password: validatePasswordPresent(password),
    };
    setErrors(next);
    if (next.identifier || next.password) return;

    setFormError(null);
    setSubmitting(true);

    try {
      await login({ ...identifierBody(identifier), password, platform: 'web' });
      navigate(returnTo, { replace: true });
    } catch (error) {
      // "That is not your password" belongs on the password field.
      if (error.code === 'INVALID_CREDENTIALS') {
        setErrors({ password: 'That mobile number, email or password is not right.' });
      } else {
        setErrors(error.fields || {});
        setFormError(error);
      }
    } finally {
      setSubmitting(false);
    }
  }

  /** Login option B, step one: ask for a code. */
  async function handleSendCode() {
    const problem = validateIdentifier(identifier);
    if (problem) {
      setErrors({ identifier: problem });
      return;
    }

    setErrors({});
    setFormError(null);
    setSendingCode(true);

    try {
      const response = await api.post('/auth/send-otp', {
        ...identifierBody(identifier),
        purpose: 'login',
      });
      const fresh = unwrap(response);

      setChallenge(fresh);
      setResendIn(fresh.resendInSeconds ?? otpResendCooldownSeconds);
      setExpiresIn(fresh.expiresInSeconds ?? 0);
      // Shown by the server only when a delivery provider is mocked, outside
      // production. Pre-filling it is the documented testing affordance.
      setCode(fresh.devOtp || '');
      setCodeError(null);
    } catch (caught) {
      const normalised = toApiError(caught);
      setFormError(normalised);

      // A cooldown error says when to try again; adopt it rather than guess.
      const retryAfter = Number(normalised.details?.retryAfterSeconds);
      if (Number.isFinite(retryAfter) && retryAfter > 0) setResendIn(retryAfter);
    } finally {
      setSendingCode(false);
    }
  }

  /** Step two: verifying a `login` code returns a full session. */
  async function handleVerifyCode(submitted = code) {
    const problem = validateOtp(submitted, codeLength);
    if (problem) {
      setCodeError(problem);
      return;
    }

    setCodeError(null);
    setFormError(null);
    setVerifying(true);

    try {
      const response = await api.post('/auth/verify-otp', {
        ...identifierBody(identifier),
        purpose: 'login',
        otp: submitted.trim(),
        platform: 'web',
      });
      adoptSession(unwrap(response));
      navigate(returnTo, { replace: true });
    } catch (caught) {
      const normalised = toApiError(caught);

      if (normalised.fields?.otp) {
        setCodeError(normalised.fields.otp);
      } else if (
        normalised.code === 'ACCOUNT_NOT_FOUND' ||
        normalised.code === 'ACCOUNT_SUSPENDED'
      ) {
        // The panel cannot succeed for this account, so retire it rather than
        // leave a code box that will never work.
        setChallenge(null);
        setFormError(normalised);
      } else {
        setFormError(normalised);
      }

      setCode('');
    } finally {
      setVerifying(false);
    }
  }

  const codeLabel = looksLikeEmail(identifier) ? 'Send me a code' : 'Text me a code';

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Use the same account as the mobile app - your bookings are the same either way."
      footer={
        <p>
          New here?{' '}
          <Link to="/register" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
            Create an account
          </Link>
        </p>
      }
    >
      {/* The two ways in. Tabs rather than a link, because they are equals. */}
      <div
        className="mb-4 inline-flex w-full rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
        role="tablist"
      >
        {[
          { value: 'password', label: 'Password' },
          { value: 'code', label: 'One-time code' },
        ].map((option) => {
          const isActive = option.value === mode;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setMode(option.value);
                setFormError(null);
              }}
              className={[
                'tap-target flex-1 rounded-md px-3 py-2 text-sm font-semibold transition',
                isActive
                  ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-ink dark:text-slate-400 dark:hover:text-slate-100',
              ].join(' ')}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
        {formError ? <Alert tone="error">{formError.message}</Alert> : null}

        <TextField
          label="Mobile number or email"
          value={identifier}
          onChange={(event) => {
            setIdentifier(event.target.value);
            setErrors((current) => ({ ...current, identifier: null }));
          }}
          error={errors.identifier || errors.phone || errors.email}
          autoComplete="username"
          inputMode={looksLikeEmail(identifier) ? 'email' : 'tel'}
          placeholder="98765 43210"
        />

        {mode === 'password' ? (
          <>
            <PasswordField
              label="Password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setErrors((current) => ({ ...current, password: null }));
              }}
              error={errors.password}
              autoComplete="current-password"
              hint={
                <Link
                  to="/forgot-password"
                  className="font-medium text-brand-700 hover:underline dark:text-brand-300"
                >
                  Forgot password?
                </Link>
              }
            />

            <Button
              type="submit"
              variant="cta"
              size="lg"
              fullWidth
              loading={submitting}
              loadingLabel="Signing in"
            >
              Sign in
            </Button>
          </>
        ) : (
          <div className="space-y-4">
            {!challenge ? (
              <>
                <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">
                  We will send a {codeLength}-digit code to the mobile number or
                  email address on your account. No password needed.
                </p>
                <Button
                  variant="cta"
                  size="lg"
                  fullWidth
                  loading={sendingCode}
                  loadingLabel="Sending code"
                  onClick={handleSendCode}
                >
                  {codeLabel}
                </Button>
              </>
            ) : (
              <div className="animate-fade-in space-y-4 rounded-lg bg-slate-50 p-4 dark:bg-slate-800/60">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {challenge.deliveredTo && challenge.deliveryChannel
                    ? `We ${
                        challenge.deliveryChannel === 'email' ? 'emailed' : 'sent'
                      } a code to ${challenge.deliveredTo}.`
                    : challenge.maskedDestination
                      ? `We sent a code to ${challenge.maskedDestination}.`
                      : 'We sent you a code.'}
                </p>

                {/*
                  Called out when the code did not go where the customer typed -
                  the single most confusing thing about this flow.
                */}
                {challenge.deliveryChannel &&
                challenge.deliveryChannel !== 'sms' &&
                !looksLikeEmail(identifier) ? (
                  <Alert tone="info">
                    It was sent by{' '}
                    {challenge.deliveryChannel === 'email' ? 'email' : challenge.deliveryChannel},
                    not by text.
                  </Alert>
                ) : null}

                {challenge.devOtp ? (
                  <Alert tone="info" title="Development mode">
                    No message was sent because the server is using a mock
                    provider. Your code is{' '}
                    <span className="font-mono font-bold">{challenge.devOtp}</span>.
                  </Alert>
                ) : null}

                <OtpInput
                  value={code}
                  onChange={(next) => {
                    setCode(next);
                    setCodeError(null);
                  }}
                  onComplete={(complete) => handleVerifyCode(complete)}
                  length={codeLength}
                  disabled={verifying}
                  error={Boolean(codeError)}
                />

                {codeError ? (
                  <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                    {codeError}
                  </p>
                ) : null}

                {expiresIn > 0 ? (
                  <p
                    className="text-center text-xs text-slate-500 dark:text-slate-400"
                    aria-live="polite"
                  >
                    This code expires in {formatCountdown(expiresIn)}.
                  </p>
                ) : null}

                <Button
                  variant="cta"
                  size="lg"
                  fullWidth
                  loading={verifying}
                  loadingLabel="Signing in"
                  onClick={() => handleVerifyCode()}
                >
                  Sign in
                </Button>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="ghost"
                    className="flex-1"
                    disabled={resendIn > 0 || verifying}
                    loading={sendingCode}
                    loadingLabel="Sending"
                    onClick={handleSendCode}
                  >
                    {resendIn > 0 ? `Resend in ${formatCountdown(resendIn)}` : 'Resend code'}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setChallenge(null);
                      setCode('');
                      setCodeError(null);
                    }}
                    disabled={verifying}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </form>
    </AuthLayout>
  );
}
