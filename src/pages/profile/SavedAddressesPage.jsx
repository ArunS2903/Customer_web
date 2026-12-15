import { useCallback, useEffect, useState } from 'react';
import { api, toApiError, unwrap } from '../../lib/api';
import { validateAddressLabel } from '../../lib/validators';
import { addressDetail, shortAddress } from '../../lib/format';
import { useAuth } from '../../auth/AuthContext';
import { LocationPicker } from '../../components/booking/LocationPicker';
import { Alert, Badge, EmptyState, ErrorState } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { Card, PageHeader } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { SkeletonRows } from '../../components/ui/Spinner';
import { TextField } from '../../components/ui/Field';

/** The two the backend treats as singletons, offered as one-tap labels. */
const SUGGESTED_LABELS = ['Home', 'Office'];

/**
 * The places this customer travels from, as the app's saved-addresses screen
 * manages them.
 *
 * Saving is two steps because a saved address is two things: a point on the
 * map, which the picker produces with coordinates attached, and a name the
 * customer will recognise later. Asking for both at once would mean a form
 * with a free-text address field, and a typed address has no coordinates -
 * which `POST /customers/me/addresses` requires.
 *
 * **Home and Office are singletons server-side**: saving a second Home
 * replaces the first rather than adding one. That is said out loud here,
 * because silently replacing a saved address would be a surprise.
 */
export function SavedAddressesPage() {
  const { refreshCustomer } = useAuth();

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pendingPlace, setPendingPlace] = useState(null);
  const [label, setLabel] = useState('');
  const [labelError, setLabelError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [notice, setNotice] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .get('/customers/me/addresses', { signal: controller.signal })
      .then((response) => {
        // `items` is the key this endpoint answers with; the POST on the same
        // path replies with `savedAddresses` instead.
        const data = unwrap(response);
        setAddresses(Array.isArray(data?.items) ? data.items : []);
      })
      .catch((caught) => {
        if (controller.signal.aborted) return;
        setError(toApiError(caught));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => load(), [load]);

  function handlePlaceChosen(place) {
    setPendingPlace(place);
    setLabel('');
    setLabelError(null);
    setSaveError(null);
  }

  const existingLabels = addresses.map((entry) => (entry.label || '').toLowerCase());

  async function handleSave(event) {
    event.preventDefault();

    const problem = validateAddressLabel(label);
    if (problem) {
      setLabelError(problem);
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      const response = await api.post('/customers/me/addresses', {
        label: label.trim(),
        address: pendingPlace.address,
        latitude: pendingPlace.latitude,
        longitude: pendingPlace.longitude,
        ...(pendingPlace.placeId ? { placeId: pendingPlace.placeId } : {}),
      });

      const saved = unwrap(response)?.savedAddresses;
      if (Array.isArray(saved)) setAddresses(saved);
      else load();

      // The customer object carries `savedAddresses` too, and the booking card
      // reads Home and Office from it.
      refreshCustomer().catch(() => {});

      setNotice(`"${label.trim()}" was saved.`);
      setPendingPlace(null);
      setLabel('');
    } catch (caught) {
      const normalised = toApiError(caught);
      if (normalised.fields?.label) setLabelError(normalised.fields.label);
      else setSaveError(normalised);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);

    try {
      const response = await api.delete(`/customers/me/addresses/${confirmDelete.id}`);
      const saved = unwrap(response)?.savedAddresses;
      if (Array.isArray(saved)) setAddresses(saved);
      else load();

      refreshCustomer().catch(() => {});
      setNotice(`"${confirmDelete.label}" was removed.`);
      setConfirmDelete(null);
    } catch (caught) {
      setSaveError(toApiError(caught));
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Saved addresses"
        description="Places you travel from often, ready to pick when you book."
        action={
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" to="/profile">
              Back
            </Button>
            <Button variant="cta" size="sm" onClick={() => setPickerOpen(true)}>
              Add an address
            </Button>
          </div>
        }
      />

      {notice ? (
        <Alert tone="success" className="mb-4" onDismiss={() => setNotice(null)}>
          {notice}
        </Alert>
      ) : null}

      {saveError ? (
        <Alert tone="error" className="mb-4" onDismiss={() => setSaveError(null)}>
          {saveError.message}
        </Alert>
      ) : null}

      {loading ? (
        <Card>
          <SkeletonRows rows={3} />
        </Card>
      ) : error ? (
        <Card>
          <ErrorState message={error.message} onRetry={load} />
        </Card>
      ) : addresses.length ? (
        <Card padded={false}>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {addresses.map((entry) => (
              <li key={entry.id} className="flex items-start gap-3 p-4 sm:px-6">
                <span
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200"
                  aria-hidden="true"
                >
                  <LabelIcon label={entry.label} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink dark:text-slate-100">
                      {entry.label}
                    </p>
                    {SUGGESTED_LABELS.includes(entry.label) ? (
                      <Badge tone="slate">Only one</Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 break-words text-sm text-slate-600 dark:text-slate-400">
                    {shortAddress(entry.address)}
                  </p>
                  {addressDetail(entry.address) ? (
                    <p className="text-xs text-slate-500 dark:text-slate-500">
                      {addressDetail(entry.address)}
                    </p>
                  ) : null}
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  onClick={() => setConfirmDelete(entry)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card>
          <EmptyState
            title="No saved addresses yet"
            description="Save the places you set off from - your home, your office - and they are one tap away next time you book."
            action={<Button variant="cta" onClick={() => setPickerOpen(true)}>Add an address</Button>}
          />
        </Card>
      )}

      <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
        Home and Office can each be saved once - saving a new one replaces the
        old. You can keep up to twenty others.
      </p>

      {/* Step 1: a point on the map, with coordinates attached. */}
      <LocationPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handlePlaceChosen}
        title="Find the address"
        description="Search for it, or use where you are now."
      />

      {/* Step 2: the name the customer will recognise it by. */}
      <Modal
        open={Boolean(pendingPlace)}
        onClose={() => setPendingPlace(null)}
        title="Name this address"
        description="You will pick it by this name when you book."
      >
        <div className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
          <p className="font-medium text-ink dark:text-slate-100">
            {shortAddress(pendingPlace?.address)}
          </p>
          {addressDetail(pendingPlace?.address) ? (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {addressDetail(pendingPlace?.address)}
            </p>
          ) : null}
        </div>

        <form onSubmit={handleSave} noValidate className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_LABELS.map((suggestion) => (
              <Button
                key={suggestion}
                variant={label === suggestion ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => {
                  setLabel(suggestion);
                  setLabelError(null);
                }}
              >
                {suggestion}
              </Button>
            ))}
          </div>

          <TextField
            label="Name"
            value={label}
            onChange={(event) => {
              setLabel(event.target.value);
              setLabelError(null);
            }}
            error={labelError}
            maxLength={40}
            placeholder="Home, Office, Mum's place"
            autoCapitalize="words"
            description={
              existingLabels.includes(label.trim().toLowerCase())
                ? `You already have an address called "${label.trim()}". Saving will replace it.`
                : 'Up to 40 characters.'
            }
          />

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="cta" loading={saving} loadingLabel="Saving">
              Save address
            </Button>
            <Button variant="secondary" onClick={() => setPendingPlace(null)} disabled={saving}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title={`Remove "${confirmDelete?.label}"?`}
        description="This only removes the shortcut. Bookings you made from it are untouched."
      >
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {confirmDelete?.address}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="danger" loading={deleting} loadingLabel="Removing" onClick={handleDelete}>
            Remove it
          </Button>
          <Button variant="secondary" onClick={() => setConfirmDelete(null)} disabled={deleting}>
            Keep it
          </Button>
        </div>
      </Modal>
    </>
  );
}

function LabelIcon({ label }) {
  if (label === 'Home') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="m4 11 8-6.5 8 6.5M6.5 9.8V19h11V9.8M10 19v-5h4v5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (label === 'Office') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M4 20V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v15M15 20V10h4a1 1 0 0 1 1 1v9M3 20h18M8 8h3M8 12h3"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
