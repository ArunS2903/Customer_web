# Customer Website

The customer-facing website for PP Track. A visitor picks their dates
and route, chooses a vehicle from the operator's fleet, sees the full cost, and
confirms a booking - the same flow as the Flutter customer app, in a browser.

React 18 + Vite + Tailwind, talking to the same backend and the same database
as the mobile app over the public `/api/v1/*` customer endpoints. It adds no
backend of its own and no endpoints: every rate, day count, total, status and
payment decision belongs to the server.

API reference: [`../docs/API.md`](../docs/API.md).

## Run it

The backend must be running and seeded first (see the
[root README](../README.md)).

```bash
npm install
cp .env.example .env
npm run dev
```

It serves on <http://localhost:5175>. That origin **must** appear in the
backend's `CORS_ORIGINS`, or the browser refuses every request:

```ini
# backend/.env
CORS_ORIGINS=http://localhost:5174,http://localhost:5175
```

5174 is the admin panel; 5173 is left for other tooling.

With the backend seeded for demo (`npm run seed -- --demo`), sign in with
`9876543210` / `Password123`.

## Configuration

Nothing environment-specific is committed. `.env.example` documents every
variable. **Every `VITE_*` value is inlined into the bundle and is public.**

| Variable | Effect when unset |
|---|---|
| `VITE_API_BASE_URL` | Defaults to `http://localhost:5000/api/v1` |
| `VITE_APP_NAME` | Defaults to `PP Track` |
| `VITE_GOOGLE_MAPS_API_KEY` | Switches address autocomplete from OpenStreetMap to Google Places |

### Why the Maps key is optional

The backend needs an address *and* coordinates for a pickup and a drop
(`placeInput` requires both), because "where is the car going" is an
operational question and a silently failed geocode sends a driver to the wrong
place. So every way of choosing a location here produces both:

1. **Address search** - OpenStreetMap search works without a key; a configured
   Google key switches autocomplete to Google Places.
2. **Map selection** - pan an OpenStreetMap map under a fixed pin, with the
   chosen coordinates reverse-geocoded to an address. Pickup selection is
   limited to Ramanathapuram district; destinations are unrestricted.
3. **The browser's own location** - coordinates with no street name, so the
   customer is asked to describe the spot. That is often better anyway: a
   pickup point is "the side gate", not an address.
4. **Saved addresses** - `GET /customers/me/addresses`, which already carry
   coordinates. Read-only here; they are managed in the mobile app.
5. **Recent places** - this browser's own history, in `localStorage`.

OpenStreetMap search, map tiles, and reverse geocoding are subject to the
provider's fair-use limits and attribution requirements. Use a key **restricted
to this website's origin** if configuring Google Places, distinct from the
app's Android SDK key and from the backend's server key.

## The booking flow

Four steps, in the app's order and with the app's labels:

| Step | Page | Calls |
|---|---|---|
| 1. Trip details | `/` | - |
| 2. Vehicle | `/vehicles`, `/vehicles/:id` | `GET /vehicles?availableFrom&availableTo`, `POST /bookings/quote` |
| 3. Confirm | `/confirm` | `POST /bookings/quote`, `POST /bookings` |
| 4. Booked | `/bookings/:id` | `GET /bookings/:id`, payment and cancellation |

**Dates come first**, because which vehicles exist at all depends on them.
Asking for a car before a date would mean offering cars that cannot be had.

**Changing the dates clears the chosen vehicle and its quote.** A car free on
the 12th is not necessarily free on the 19th, and carrying the selection across
a date change would let somebody reach the confirmation screen holding a
booking the server will refuse.

**The quote is re-fetched on the confirmation screen**, on open when it has
gone cold and on demand from the screen itself. Between choosing a vehicle and
confirming, another customer may have taken it; the re-quote is how this screen
finds out before taking a payment method and submitting.

**Duplicate bookings are prevented by the server, with the UI as a courtesy.**
An `idempotencyKey` is minted when the customer commits to a specific car and
price, and reused across every retry of that attempt. The draft - key included
- lives in `sessionStorage`, so a mid-booking reload cannot produce a second
booking. The disabled Confirm button is local state and would not survive that
reload; the key does.

**No price is computed here.** `billableDays()` exists only to label the date
pickers before a quote exists, and mirrors the backend's rule exactly, grace
period included. Every charged figure is `quote.hire.*`.

## Payment

Two methods, and which are offered is the server's decision - the quote's
`paymentMethods` array, narrowed to what the operator can actually take.

- **Cash on Pay** (`Cash`) - pay the operator when the travel is complete.
- **Online Payment** (`GPay`) - a `upi://pay` deep link to the operator's own
  VPA, withheld entirely where no payee is configured.

The stored values stay `Cash` and `GPay` while the customer sees "Cash on Pay"
and "Online Payment", exactly as in the app: those strings are on every
historical booking and renaming them would mean a migration.

**A customer cannot mark their own booking paid.** Nothing trustworthy comes
back from a UPI deep link - the paying device composes the result and reports
success whether or not money moved. So the customer submits the reference from
their receipt, which moves the payment to `Awaiting Verification`, and an admin
confirms it against the bank credit. `Paid` is reachable only from the admin
API.

## Layout

```
src/
├── main.jsx, App.jsx         entry and the router
├── lib/
│   ├── api.js                axios instance, session, refresh coalescing
│   ├── constants.js          the enums, mirroring backend/src/constants/domain.js
│   ├── format.js             money, dates, distances - presentation only
│   ├── validators.js         mirrors the app's validators and phone.js
│   ├── places.js             the four location sources
│   ├── appConfig.js          GET /public/app-config, fetched once
│   ├── recentPlaces.js       localStorage, mirrors the app's PrefsStore
│   └── idempotency.js        one key per booking attempt
├── auth/                     AuthContext and the route guards
├── booking/                  BookingDraftContext - the flow's state
├── components/
│   ├── ui/                   Button, Card, Field, Feedback, Modal, Spinner, Pagination
│   ├── layout/               SiteShell, AuthLayout, Logo
│   └── booking/              the flow's own components
└── pages/                    one file per route
```

The conventions follow `admin-travels/`: the same stack, the same `lib/api.js`
envelope handling, the same component API, the same `.env` contract. The
palette does not: it is the app's travel-blue ramp from
`customer_app/lib/core/theme/app_colors.dart`, because the admin panel is
internal tooling and the app is what a customer has already seen.

## Session handling

Both tokens live in `localStorage` - a customer booking a car expects to still
be signed in tomorrow, which is why the app keeps its tokens in the device
keystore. The access token is short-lived; the refresh token is one-use and
rotates on every refresh.

Concurrent 401s share **one** in-flight refresh. Without that, three parallel
requests would each rotate a one-use refresh token and the second and third
would present a revoked one, tripping the backend's reuse alarm and signing out
a customer who did nothing wrong.

**Being offline is not being signed out.** A network failure during the
startup profile fetch keeps the session; only an error that actually says the
session is finished signs anybody out.

## Accessibility

- Status is never colour alone: every badge carries its text, and the progress
  timeline labels each step "Done", "Now" or "To come" beside the dot.
- Every field wires `aria-invalid` and `aria-describedby` to its own error.
- Errors use `role="alert"`, so a failed submit is announced to somebody whose
  focus is still in a field.
- The modal traps Tab, closes on Escape, and returns focus to whatever opened
  it.
- Tap targets are at least 44px on touch screens.
- A skip link precedes the header, because the mobile nav makes the page long.

## Known limitations

- **The route is not drawn on a map after booking.** The app draws the saved
  route; the website currently shows its addresses as text.
- **Profile editing is not here.** Name, mobile and email are shown read-only
  on the confirmation screen and changed in the mobile app.
- **No live status updates.** The app subscribes to Socket.IO; this reads
  status on load. A booking page shows the status as of when it was opened.
- **Saved addresses are read-only.** Adding and deleting them is the app's job.
- **The newer payment endpoints the app calls** - `/payment/order`,
  `/payment/verify`, `/payment/confirm-cash`, `/payment/acknowledge` - do not
  exist in this backend. The site uses `/payment/intent` and
  `/payment/reference`, which do.

## Build

```bash
npm run build     # -> dist/
npm run preview
```

`dist/` is a static bundle; serve it from any static host with a rewrite to
`index.html` so client-side routes resolve.
