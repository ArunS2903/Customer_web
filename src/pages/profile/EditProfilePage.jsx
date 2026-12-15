import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, toApiError, unwrap } from '../../lib/api';
import {
  normalizePhone,
  validateEmail,
  validateFullName,
  validatePhone,
} from '../../lib/validators';
import { useAuth } from '../../auth/AuthContext';
import { Alert, Badge } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, PageHeader } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { TextField } from '../../components/ui/Field';

/**
 * Changing the name, mobile number or email address on the account.
 *
 * The rule that shapes this whole screen is the backend's: **changing an
 * already verified phone or email requires a `verificationToken` from an OTP
 * sent to the new value**, and the API takes one token, so only one identifier
 * may move at a time. Without that gate a stolen session could walk the
 * account onto an attacker's number and then keep it by signing in with a code.
 *
 * So there are two paths:
 *
 *  - **Name only, or an unverified email.** Saved directly. Demanding a code
 *    sent to an address that never worked would trap the customer on a typo.
 *  - **A verified phone or email.** Confirm what is about to happen, send a
 *    code to the *new* value, verify it, and come back here with the token -
 *    which is then spent on exactly this change.
 *
 * The pending change travels to the OTP screen and back in router state rather
 * than being re-read from the form, because the form is remounted on return.
 */
export function EditProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { customer, setCustomer, refreshCustomer } = useAuth();

  const [form, setForm] = useState(() => ({
    fullName: customer?.fullName || '',
    phone: customer?.phone || '',
    email: customer?.email || '',
  }));

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [confirming, setConfirming] = useState(null);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: null }));
    setSaved(false);
  }

  /**
   * Returning from the OTP screen with a token. `appliedRef` stops the change
   * being replayed if this page re-renders with the same router state still
   * attached - the token is one-use and a second attempt would fail noisily.
   */
  const appliedRef = useRef(false);
  useEffect(() => {
    const token = location.state?.verificationToken;
    const pending = location.state?.profileUpdate;
    if (!token || !pending || appliedRef.current) return;

    appliedRef.current = true;
    submit(pending, token);
    // Clear the state so a reload does not try to spend the token again.
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  if (!customer) return null;

  const emailIsVerified = Boolean(customer.email) && Boolean(customer.emailVerified);
  const phoneIsVerified = Boolean(customer.phoneVerified);

  /** What the customer has actually changed, normalised the way the API wants it. */
  function diff() {
    const nextPhone = normalizePhone(form.phone);
    const nextEmail = form.email.trim().toLowerCase();

    return {
      fullName: form.fullName.trim() !== (customer.fullName || '') ? form.fullName.trim() : null,
      phone: nextPhone && nextPhone !== customer.phone ? nextPhone : null,
      email: nextEmail !== (customer.email || '').toLowerCase() ? nextEmail : null,
    };
  }

  function validate(changes) {
    const next = {};
    if (changes.fullName !== null) next.fullName = validateFullName(form.fullName);
    if (changes.phone !== null) next.phone = validatePhone(form.phone);
    if (changes.email !== null) next.email = validateEmail(form.email, { optional: true });
    return next;
  }

  async function submit(changes, verificationToken) {
    setSaving(true);
    setFormError(null);

    try {
      const body = {
        ...(changes.fullName ? { fullName: changes.fullName } : {}),
        ...(changes.phone ? { phone: changes.phone } : {}),
        ...(changes.email !== null && changes.email !== undefined ? { email: changes.email } : {}),
        ...(verificationToken ? { verificationToken } : {}),
      };

      const response = await api.put('/customers/me', body);
      const updated = unwrap(response)?.customer;
      if (updated) setCustomer(updated);
      else await refreshCustomer();

      setSaved(true);
      setErrors({});
    } catch (caught) {
      const normalised = toApiError(caught);
      setErrors(normalised.fields || {});
      setFormError(normalised);
    } finally {
      setSaving(false);
    }
  }

  /** Sends a code to the *new* value, then hands over to the OTP screen. */
  async function sendCodeFor(field, changes) {
    setSendingCode(true);
    setFormError(null);

    const purpose = field === 'phone' ? 'verify_phone' : 'verify_email';
    const identifier = field === 'phone' ? changes.phone : changes.email;

    try {
      const response = await api.post('/auth/send-otp', {
        ...(field === 'phone' ? { phone: changes.phone } : { email: changes.email }),
        purpose,
      });

      navigate('/verify-otp', {
        state: {
          identifier,
          purpose,
          challenge: unwrap(response),
          profileUpdate: changes,
          returnTo: '/profile/edit',
        },
      });
    } catch (caught) {
      const normalised = toApiError(caught);
      setErrors(normalised.fields || {});
      setFormError(normalised);
      setConfirming(null);
    } finally {
      setSendingCode(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const changes = diff();
    const problems = validate(changes);
    setErrors(problems);
    if (Object.values(problems).some(Boolean)) return;

    const changedFields = Object.entries(changes)
      .filter(([, value]) => value !== null)
      .map(([field]) => field);

    if (!changedFields.length) {
      setFormError({ message: 'Nothing has changed yet.' });
      return;
    }

    // The API takes one verification token, so one identifier at a time.
    const identifierChanges = changedFields.filter((field) => field !== 'fullName');
    if (identifierChanges.length > 1) {
      setFormError({
        message:
          'Change your mobile number and your email address one at a time - each needs its own verification code.',
      });
      return;
    }

    const needsCode =
      (changes.phone && phoneIsVerified) || (changes.email && emailIsVerified);

    if (needsCode) {
      setConfirming({ field: changes.phone ? 'phone' : 'email', changes });
      return;
    }

    submit(changes, null);
  }

  /** "Verify my email address" - no change, just prove the one on file. */
  async function handleVerifyExistingEmail() {
    setSendingCode(true);
    setFormError(null);

    try {
      const response = await api.post('/auth/send-otp', {
        email: customer.email,
        purpose: 'verify_email',
      });

      navigate('/verify-otp', {
        state: {
          identifier: customer.email,
          purpose: 'verify_email',
          challenge: unwrap(response),
          profileUpdate: { fullName: null, phone: null, email: customer.email },
          returnTo: '/profile/edit',
        },
      });
    } catch (caught) {
      setFormError(toApiError(caught));
    } finally {
      setSendingCode(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Personal details"
        description="The name and contact details the operator has for you."
        action={
          <Button variant="ghost" size="sm" to="/profile">
            Back
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {saved ? (
                <Alert tone="success" onDismiss={() => setSaved(false)}>
                  Your details were saved.
                </Alert>
              ) : null}

              {formError ? (
                <Alert tone="error" onDismiss={() => setFormError(null)}>
                  {formError.message}
                </Alert>
              ) : null}

              <TextField
                label="Full name"
                value={form.fullName}
                onChange={(event) => update('fullName', event.target.value)}
                error={errors.fullName}
                autoComplete="name"
                autoCapitalize="words"
                maxLength={80}
              />

              <TextField
                label="Mobile number"
                hint={phoneIsVerified ? 'Verified' : 'Not verified'}
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
                error={errors.phone}
                autoComplete="tel"
                inputMode="tel"
                description={
                  phoneIsVerified
                    ? 'Changing this sends a code to the new number before it takes effect.'
                    : 'We text your driver\u2019s details to this number.'
                }
              />

              <TextField
                label="Email address"
                hint={customer.email ? (emailIsVerified ? 'Verified' : 'Not verified') : 'Optional'}
                type="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
                error={errors.email}
                autoComplete="email"
                inputMode="email"
                description={
                  emailIsVerified
                    ? 'Changing this sends a code to the new address before it takes effect.'
                    : 'Lets you sign in by email and reset a forgotten password.'
                }
              />

              {customer.email && !emailIsVerified ? (
                <Button
                  variant="secondary"
                  fullWidth
                  loading={sendingCode}
                  loadingLabel="Sending code"
                  onClick={handleVerifyExistingEmail}
                >
                  Verify my email address
                </Button>
              ) : null}

              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit" variant="cta" loading={saving} loadingLabel="Saving">
                  Save changes
                </Button>
                <Button variant="ghost" to="/profile" disabled={saving}>
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader title="Why we ask for a code" icon={<ShieldIcon />} />
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
              A verified mobile number or email address is how you get back into
              your account if you lose your password - and how a stranger would,
              if they could change it without proving they hold it.
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
              So a change to either is confirmed by a code sent to the{' '}
              <strong className="font-semibold text-ink dark:text-slate-100">new</strong> value.
              Your current details stay exactly as they are until that code is
              entered.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone={phoneIsVerified ? 'green' : 'amber'}>
                Mobile {phoneIsVerified ? 'verified' : 'unverified'}
              </Badge>
              {customer.email ? (
                <Badge tone={emailIsVerified ? 'green' : 'amber'}>
                  Email {emailIsVerified ? 'verified' : 'unverified'}
                </Badge>
              ) : null}
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={Boolean(confirming)}
        onClose={() => setConfirming(null)}
        title={
          confirming?.field === 'phone' ? 'Change your mobile number?' : 'Change your email address?'
        }
        description="We will send a code to the new one to confirm it is yours."
      >
        <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">
          {confirming?.field === 'phone' ? (
            <>
              Your number will change from{' '}
              <strong className="font-semibold text-ink dark:text-slate-100">
                {customer.phone}
              </strong>{' '}
              to{' '}
              <strong className="font-semibold text-ink dark:text-slate-100">
                {confirming?.changes.phone}
              </strong>
              . Driver details and sign-in codes will go to the new number from
              then on.
            </>
          ) : (
            <>
              Your email address will change from{' '}
              <strong className="font-semibold text-ink dark:text-slate-100">
                {customer.email}
              </strong>{' '}
              to{' '}
              <strong className="font-semibold text-ink dark:text-slate-100">
                {confirming?.changes.email}
              </strong>
              .
            </>
          )}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            variant="cta"
            loading={sendingCode}
            loadingLabel="Sending code"
            onClick={() => sendCodeFor(confirming.field, confirming.changes)}
          >
            Send the code
          </Button>
          <Button variant="secondary" onClick={() => setConfirming(null)} disabled={sendingCode}>
            Keep what I have
          </Button>
        </div>
      </Modal>
    </>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M12 3.5 19 6v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6l7-2.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="m9 12 2 2 4-4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
