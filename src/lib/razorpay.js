/**
 * Razorpay Checkout, loaded on demand.
 *
 * The script is fetched the first time a customer actually goes to pay rather
 * than on every page load: most visits never reach a payment, and a gateway
 * script on the home page is a third-party request made on somebody's behalf
 * for nothing.
 *
 * It is only reachable at all when `features.onlinePaymentMode` is
 * `"razorpay"`. In the UPI deployment this module is never called.
 */

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

let loader = null;

export function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);

  if (!loader) {
    loader = new Promise((resolve, reject) => {
      // A reload inside one session can find the tag already in the document.
      const existing = document.querySelector(`script[src="${CHECKOUT_SRC}"]`);
      const script = existing || document.createElement('script');

      script.addEventListener('load', () => {
        if (window.Razorpay) resolve(window.Razorpay);
        else reject(new Error('The payment window could not be opened. Please try again.'));
      });

      script.addEventListener('error', () => {
        // Allow a retry: the usual cause is a dropped connection, not a
        // permanently missing script.
        loader = null;
        script.remove();
        reject(
          new Error(
            'Could not reach the payment provider. Check your connection and try again.'
          )
        );
      });

      if (!existing) {
        script.src = CHECKOUT_SRC;
        script.async = true;
        document.head.appendChild(script);
      }
    });
  }

  return loader;
}

/**
 * Opens checkout for an order and resolves with what the gateway handed back.
 *
 * **Nothing here decides that a payment succeeded.** The handler's payload is
 * composed on the paying device and is only a claim; it is passed to
 * `POST /bookings/:id/payment/verify`, where the backend checks the signature
 * and independently fetches the payment from Razorpay. That is the only place
 * a booking becomes `Paid`.
 *
 * A dismissed window rejects with `code: 'PAYMENT_CANCELLED'` so the caller can
 * tell "they closed it" apart from "it failed", which are different things to
 * say to somebody.
 */
export function openRazorpayCheckout({ order, customer, appName, bookingCode, description }) {
  return loadRazorpayCheckout().then(
    (Razorpay) =>
      new Promise((resolve, reject) => {
        let settled = false;

        const checkout = new Razorpay({
          key: order.keyId,
          order_id: order.orderId,
          // Both come from the server's own booking record; neither is
          // proposed by this client.
          amount: order.amount,
          currency: order.currency || 'INR',
          name: appName || 'PP Track',
          description: description || `Booking ${bookingCode}`,
          prefill: {
            name: customer?.fullName || undefined,
            contact: customer?.phone || undefined,
            email: customer?.email || undefined,
          },
          notes: { bookingCode },
          theme: { color: '#0055fd' },
          handler: (response) => {
            settled = true;
            resolve({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
          },
          modal: {
            ondismiss: () => {
              if (settled) return;
              const error = new Error('Payment was cancelled.');
              error.code = 'PAYMENT_CANCELLED';
              reject(error);
            },
          },
        });

        checkout.on('payment.failed', (event) => {
          if (settled) return;
          settled = true;
          const error = new Error(
            event?.error?.description || 'The payment did not go through. Please try again.'
          );
          error.code = 'PAYMENT_FAILED';
          reject(error);
        });

        checkout.open();
      })
  );
}
