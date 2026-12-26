import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, toApiError, unwrap } from '../../lib/api';
import {
  identifierBody,
  looksLikeEmail,
  normalizePhone,
  validateIdentifier,
  validateEmail,
  validateOtp,
  validatePasswordPresent,
  validatePhone,
} from '../../lib/validators';
import { formatCountdown } from '../../lib/format';
import { useAuth } from '../../auth/AuthContext';
import { useBookingDraft } from '../../booking/BookingDraftContext';
import { useServerConfig } from '../../config/ServerConfigContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { OtpInput } from '../../components/OtpInput';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { PasswordField, TextField } from '../../components/ui/Field';

/**
 * Signing in.
 *
 * Mobile number + OTP verification is the default path so existing customers
 * can sign in quickly with just their phone number. Password sign-in stays
 * available on the second tab for customers who have set a password.
 *
 * After signing in, the customer is redirected back to where they came from
 * (e.g. `/confirm` to continue their booking).
 */
export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, adoptSession } = useAuth();
  const { draft } = useBookingDraft();
  const { otpLength, otpResendCooldownSeconds } = useServerConfig();

  const returnTo = location.state?.from || '/';
  const bookingVehicleName =
    location.state?.bookingVehicleName ||
    (returnTo === '/confirm' ? draft.vehicle?.name : null);
  const prefilledPhone = location.state?.phone || '';

  const [mode, setMode] = useState('code');
  const [otpMethod, setOtpMethod] = useState('whatsapp');
  const [identifier, setIdentifier] = useState(prefilledPhone);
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
  const isReturningToBooking = returnTo === '/confirm';

  const ticking = resendIn > 0 || expiresIn > 0;
  useEffect(() => {
    if (!ticking) return undefined;
    const timer = setInterval(() => {
      setResendIn((current) => Math.max(0, current - 1));
      setExpiresIn((current) => Math.max(0, current - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [ticking]);

  // Changing the number retires the current OTP challenge so a code requested
  // for one number cannot be submitted against another.
  const identifierRef = useRef(identifier);
  useEffect(() => {
    if (identifierRef.current !== identifier) {
      identifierRef.current = identifier;
      setChallenge(null);
      setCode('');
      setCodeError(null);
    }
  }, [identifier]);

  async function handleFormSubmit(event) {
    event.preventDefault();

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

  /** Step 1 of Mobile + OTP login: request an OTP. */
  async function handleSendCode() {
    const problem =
      otpMethod === 'email' ? validateEmail(identifier) : validatePhone(identifier);
    if (problem) {
      setErrors({ identifier: problem });
      return;
    }

    setErrors({});
    setFormError(null);
    setSendingCode(true);

    try {
      const response = await api.post('/auth/send-otp', {
        ...(otpMethod === 'email'
          ? { email: identifier.trim().toLowerCase() }
          : { phone: normalizePhone(identifier) }),
        purpose: 'login',
        deliveryChannel: otpMethod,
      });
      const fresh = unwrap(response);

      setChallenge(fresh);
      setResendIn(fresh.resendInSeconds ?? otpResendCooldownSeconds);
      setExpiresIn(fresh.expiresInSeconds ?? 0);
      // Pre-filled only when the server explicitly returns devOtp in dev mode.
      setCode(fresh.devOtp || '');
      setCodeError(null);
    } catch (caught) {
      const normalised = toApiError(caught);
      setFormError(normalised);

      const retryAfter = Number(normalised.details?.retryAfterSeconds);
      if (Number.isFinite(retryAfter) && retryAfter > 0) setResendIn(retryAfter);
    } finally {
      setSendingCode(false);
    }
  }

  /** Step 2 of Mobile + OTP login: verify OTP and adopt session. */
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

  const registerLinkState = {
    from: returnTo,
    bookingVehicleName,
    ...(!looksLikeEmail(identifier) && identifier.trim() ? { phone: identifier.trim() } : {}),
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Choose where to receive your one-time verification code."
      footer={
        <p>
          New here?{' '}
          <Link
            to="/register"
            state={registerLinkState}
            className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
          >
            Create an account
          </Link>
        </p>
      }
    >
      {isReturningToBooking ? (
        <Alert tone="info" className="mb-4">
          Sign in to continue booking{' '}
          {bookingVehicleName ? (
            <strong className="font-semibold">{bookingVehicleName}</strong>
          ) : (
            'your vehicle'
          )}
          .
        </Alert>
      ) : null}

      <div
        className="mb-4 inline-flex w-full rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
        role="tablist"
      >
        {[
          { value: 'code', label: 'OTP' },
          { value: 'password', label: 'Password' },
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
                setErrors({});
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

      <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
        {formError ? (
          <Alert
            tone="error"
            action={
              formError.code === 'ACCOUNT_NOT_FOUND' ? (
                <Button variant="secondary" size="sm" to="/register" state={registerLinkState}>
                  Create account
                </Button>
              ) : null
            }
          >
            {formError.code === 'ACCOUNT_NOT_FOUND'
              ? 'No account found for this mobile number. Create an account to continue.'
              : formError.message}
          </Alert>
        ) : null}

        {mode === 'code' && !challenge ? (
          <div
            className="mb-1 inline-flex w-full rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            role="group"
            aria-label="OTP delivery method"
          >
            {[
              { value: 'email', label: 'Email OTP' },
              { value: 'whatsapp', label: 'WhatsApp OTP' },
            ].map((option) => {
              const isActive = option.value === otpMethod;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setOtpMethod(option.value);
                    setIdentifier('');
                    setErrors({});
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
        ) : null}

        <TextField
          label={
            mode === 'code'
              ? otpMethod === 'email'
                ? 'Email address'
                : 'Mobile number'
              : 'Mobile number or email'
          }
          value={identifier}
          onChange={(event) => {
            setIdentifier(event.target.value);
            setErrors((current) => ({ ...current, identifier: null }));
            if (formError?.code === 'ACCOUNT_NOT_FOUND') setFormError(null);
          }}
          error={errors.identifier || errors.phone || errors.email}
          autoComplete={
            mode === 'code' ? (otpMethod === 'email' ? 'email' : 'tel') : 'username'
          }
          inputMode={
            mode === 'code'
              ? otpMethod === 'email'
                ? 'email'
                : 'tel'
              : looksLikeEmail(identifier)
                ? 'email'
                : 'tel'
          }
          placeholder={
            mode === 'code' && otpMethod === 'email' ? 'you@example.com' : '98765 43210'
          }
          disabled={mode === 'code' && Boolean(challenge)}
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
              {isReturningToBooking ? 'Sign in & continue booking' : 'Sign in'}
            </Button>
          </>
        ) : (
          <div className="space-y-4">
            {!challenge ? (
              <>
                <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">
                  We will send a {codeLength}-digit verification code to your registered{' '}
                  {otpMethod === 'email' ? 'email address' : 'WhatsApp number'}.
                </p>
                <Button
                  type="submit"
                  variant="cta"
                  size="lg"
                  fullWidth
                  loading={sendingCode}
                  loadingLabel="Sending OTP"
                >
                  Send OTP
                </Button>
              </>
            ) : (
              <div className="animate-fade-in space-y-4 rounded-lg bg-slate-50 p-4 dark:bg-slate-800/60">
                <p className="text-sm font-medium text-ink dark:text-slate-100">
                  Selected method: {otpMethod === 'email' ? 'Email OTP' : 'WhatsApp OTP'}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {challenge.deliveredTo && challenge.deliveryChannel
                    ? `We ${
                        challenge.deliveryChannel === 'email' ? 'emailed' : 'sent'
                      } a ${codeLength}-digit OTP to ${challenge.deliveredTo}.`
                    : challenge.maskedDestination
                      ? `We sent a ${codeLength}-digit OTP to ${challenge.maskedDestination}.`
                      : 'We sent you a verification code.'}
                </p>

                {challenge.deliveryChannel &&
                challenge.deliveryChannel !== 'sms' &&
                !looksLikeEmail(identifier) ? (
                  <Alert tone="info">
                    Sent via{' '}
                    {challenge.deliveryChannel === 'email'
                      ? 'email'
                      : challenge.deliveryChannel === 'whatsapp'
                        ? 'WhatsApp'
                        : challenge.deliveryChannel}
                    .
                  </Alert>
                ) : null}

                {challenge.devOtp ? (
                  <Alert tone="info" title="Development mode">
                    No message was sent because the server is using a mock
                    provider. Your OTP is{' '}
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
                  type="submit"
                  variant="cta"
                  size="lg"
                  fullWidth
                  loading={verifying}
                  loadingLabel="Verifying"
                >
                  {isReturningToBooking ? 'Verify & continue booking' : 'Verify & sign in'}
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
                    {resendIn > 0 ? `Resend in ${formatCountdown(resendIn)}` : 'Resend OTP'}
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
                    Change number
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
