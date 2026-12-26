import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, toApiError, unwrap } from '../../lib/api';
import { formatCountdown } from '../../lib/format';
import {
  normalizePhone,
  validateEmail,
  validateFullName,
  validateNamePart,
  validateOtp,
  validateConfirmPassword,
  validatePassword,
  validatePhone,
} from '../../lib/validators';
import { useAuth } from '../../auth/AuthContext';
import { useBookingDraft } from '../../booking/BookingDraftContext';
import { useServerConfig } from '../../config/ServerConfigContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { OtpInput } from '../../components/OtpInput';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { PasswordField, TextField } from '../../components/ui/Field';

/**
 * Creating an account with mobile number and OTP verification.
 *
 * Step 1: Collect first and last name, mobile number, email and password, then
 *         send a `register` OTP.
 * Step 2: Verify the OTP inline to obtain a one-use `verificationToken` and
 *         create the account immediately.
 *
 * After registration, the user is signed in and redirected to `returnTo`
 * (e.g. `/confirm` to continue their booking).
 */
export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { adoptSession } = useAuth();
  const { draft } = useBookingDraft();
  const { otpLength, otpResendCooldownSeconds } = useServerConfig();

  const returnTo = location.state?.from || '/';
  const bookingVehicleName =
    location.state?.bookingVehicleName ||
    (returnTo === '/confirm' ? draft.vehicle?.name : null);
  const isReturningToBooking = returnTo === '/confirm';

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: location.state?.phone || '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [sendingCode, setSendingCode] = useState(false);
  const [otpMethod, setOtpMethod] = useState('whatsapp');

  // --- Step 2: OTP verification --------------------------------------------
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verificationToken, setVerificationToken] = useState(null);
  const [resendIn, setResendIn] = useState(0);
  const [expiresIn, setExpiresIn] = useState(0);

  const codeLength = challenge?.length || otpLength || 6;

  const ticking = resendIn > 0 || expiresIn > 0;
  useEffect(() => {
    if (!ticking) return undefined;
    const timer = setInterval(() => {
      setResendIn((current) => Math.max(0, current - 1));
      setExpiresIn((current) => Math.max(0, current - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [ticking]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({
      ...current,
      [field]: null,
      ...(field === 'firstName' ? { lastName: null } : {}),
      ...(field === 'password' ? { confirmPassword: null } : {}),
    }));
    if (field === 'phone' && formError?.code === 'ACCOUNT_EXISTS') {
      setFormError(null);
    }
  }

  async function requestRegisterOtp() {
    const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
    const next = {
      firstName: validateNamePart(form.firstName, 'first name'),
      lastName: validateNamePart(form.lastName, 'last name'),
      phone: validatePhone(form.phone),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirmPassword: validateConfirmPassword(form.confirmPassword, form.password),
    };
    if (!next.firstName && !next.lastName) {
      next.lastName = validateFullName(fullName);
    }
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setFormError(null);
    setSendingCode(true);

    try {
      const response = await api.post('/auth/send-otp', {
        phone: normalizePhone(form.phone),
        purpose: 'register',
        email: form.email.trim().toLowerCase(),
        deliveryChannel: otpMethod,
      });
      const fresh = unwrap(response);

      setChallenge(fresh);
      setVerificationToken(null);
      setResendIn(fresh.resendInSeconds ?? otpResendCooldownSeconds);
      setExpiresIn(fresh.expiresInSeconds ?? 0);
      setCode(fresh.devOtp || '');
      setCodeError(null);
    } catch (caught) {
      const normalised = toApiError(caught);
      setErrors(normalised.fields || {});
      setFormError(normalised);

      const retryAfter = Number(normalised.details?.retryAfterSeconds);
      if (Number.isFinite(retryAfter) && retryAfter > 0) setResendIn(retryAfter);
    } finally {
      setSendingCode(false);
    }
  }

  async function handleVerifyAndCreate(submitted = code) {
    if (!verificationToken) {
      const problem = validateOtp(submitted, codeLength);
      if (problem) {
        setCodeError(problem);
        return;
      }
    }

    setCodeError(null);
    setFormError(null);
    setVerifying(true);

    try {
      let token = verificationToken;
      if (!token) {
        const verified = await api.post('/auth/verify-otp', {
          phone: normalizePhone(form.phone),
          purpose: 'register',
          otp: submitted.trim(),
          platform: 'web',
        });
        token = unwrap(verified)?.verificationToken;
        setVerificationToken(token);
      }

      const created = await api.post('/auth/register', {
        fullName: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
        phone: normalizePhone(form.phone),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        verificationToken: token,
        platform: 'web',
      });

      adoptSession(unwrap(created));
      navigate(returnTo, { replace: true });
    } catch (caught) {
      const normalised = toApiError(caught);

      if (normalised.fields?.otp) {
        setCodeError(normalised.fields.otp);
        setCode('');
      } else {
        setErrors(normalised.fields || {});
        setFormError(normalised);
        if (normalised.code === 'VERIFICATION_TOKEN_EXPIRED' || normalised.code === 'VERIFICATION_TOKEN_INVALID') {
          setVerificationToken(null);
          setCode('');
        }
      }
    } finally {
      setVerifying(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (challenge) {
      handleVerifyAndCreate();
    } else {
      requestRegisterOtp();
    }
  }

  const loginLinkState = {
    from: returnTo,
    bookingVehicleName,
    ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
  };

  return (
    <AuthLayout
      title="Create an account"
      subtitle="Verify your mobile number with a one-time code to get started."
      footer={
        <p>
          Already have an account?{' '}
          <Link
            to="/login"
            state={loginLinkState}
            className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
          >
            Sign in
          </Link>
        </p>
      }
    >
      {isReturningToBooking ? (
        <Alert tone="info" className="mb-4">
          Create an account to continue booking{' '}
          {bookingVehicleName ? (
            <strong className="font-semibold">{bookingVehicleName}</strong>
          ) : (
            'your vehicle'
          )}
          .
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? (
          <Alert
            tone="error"
            action={
              formError.code === 'ACCOUNT_EXISTS' ? (
                <Button variant="secondary" size="sm" to="/login" state={loginLinkState}>
                  Sign in instead
                </Button>
              ) : null
            }
          >
            {formError.message}
          </Alert>
        ) : null}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            label="First name"
            value={form.firstName}
            onChange={(event) => update('firstName', event.target.value)}
            error={errors.firstName}
            autoComplete="given-name"
            autoCapitalize="words"
            placeholder="First name"
            disabled={Boolean(challenge)}
          />

          <TextField
            label="Last name"
            value={form.lastName}
            onChange={(event) => update('lastName', event.target.value)}
            error={errors.lastName}
            autoComplete="family-name"
            autoCapitalize="words"
            placeholder="Last name"
            disabled={Boolean(challenge)}
          />
        </div>

        <TextField
          label="Mobile number"
          value={form.phone}
          onChange={(event) =>
            update('phone', event.target.value.replace(/\D/g, '').slice(0, 10))
          }
          error={errors.phone}
          autoComplete="tel"
          inputMode="tel"
          placeholder="98765 43210"
          description={
            challenge
              ? undefined
              : otpMethod === 'whatsapp'
                ? 'Your one-time verification code and driver details will be sent to this number.'
                : 'Your one-time verification code will be sent to your email address.'
          }
          disabled={Boolean(challenge)}
        />

        <TextField
          label="Email address"
          type="email"
          value={form.email}
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
          autoComplete="email"
          inputMode="email"
          description={
            challenge
              ? undefined
              : otpMethod === 'email'
                ? 'Your one-time verification code will be sent to this email address.'
                : 'Your account email address.'
          }
          disabled={Boolean(challenge)}
        />

        <PasswordField
          label="Password"
          value={form.password}
          onChange={(event) => update('password', event.target.value)}
          error={errors.password}
          autoComplete="new-password"
          description="Use at least 8 characters, including a letter and a number."
          disabled={Boolean(challenge)}
        />

        <PasswordField
          label="Confirm password"
          value={form.confirmPassword}
          onChange={(event) => update('confirmPassword', event.target.value)}
          error={errors.confirmPassword}
          autoComplete="new-password"
          disabled={Boolean(challenge)}
        />

        {!challenge ? (
          <>
            <div
              className="inline-flex w-full rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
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
                    onClick={() => setOtpMethod(option.value)}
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

            {challenge.deliveryChannel && challenge.deliveryChannel !== 'sms' ? (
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
                No message was sent because the server is using a mock provider.
                Your OTP is{' '}
                <span className="font-mono font-bold">{challenge.devOtp}</span>.
              </Alert>
            ) : null}

            <OtpInput
              value={code}
              onChange={(next) => {
                setCode(next);
                setCodeError(null);
              }}
              onComplete={(complete) => handleVerifyAndCreate(complete)}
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
              loadingLabel="Creating account"
            >
              {isReturningToBooking
                ? 'Verify & continue booking'
                : 'Verify & create account'}
            </Button>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                className="flex-1"
                disabled={resendIn > 0 || verifying}
                loading={sendingCode}
                loadingLabel="Sending"
                onClick={requestRegisterOtp}
              >
                {resendIn > 0 ? `Resend in ${formatCountdown(resendIn)}` : 'Resend OTP'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setChallenge(null);
                  setVerificationToken(null);
                  setCode('');
                  setCodeError(null);
                  setFormError(null);
                }}
                disabled={verifying}
              >
                Change details
              </Button>
            </div>
          </div>
        )}
      </form>
    </AuthLayout>
  );
}
