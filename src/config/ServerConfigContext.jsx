import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { fetchAppConfig, getCachedAppConfig } from '../lib/appConfig';
import {
  CANCELLATION_REASONS,
  HIRE_LIMITS,
  PAYMENT_METHOD,
  paymentMethodLabel as fallbackPaymentMethodLabel,
} from '../lib/constants';

/**
 * What this deployment can actually do, from `GET /public/app-config`.
 *
 * This is the web counterpart of the app's `ServerCapabilities`, and it exists
 * for the same reason: several screens would otherwise have to hardcode a
 * decision that belongs to the operator's configuration. The two that matter
 * most:
 *
 *  - **`onlinePaymentMode`** decides the whole online-payment flow.
 *    `"razorpay"` means gateway checkout, which verifies itself; `"upi"` means
 *    a direct transfer into the operator's own UPI ID, which nothing can
 *    verify automatically, so the customer submits a reference and an
 *    administrator confirms it against the bank. `null` means there is no
 *    online route at all and only Cash on Pay may be offered. Guessing wrong
 *    here means asking somebody to pay in a way the operator cannot receive.
 *
 *  - **`paymentMethodLabels`** maps the stored value (`GPay`, `Cash`) to what
 *    a customer reads ("Online Payment", "Cash on Pay"). Serving the labels
 *    means a rewording needs no release, so they are never hardcoded here when
 *    the server has sent them.
 *
 * The config is advisory, never a gate: when the call fails the fallbacks in
 * `constants.js` are used, because a config request that times out must not
 * stop somebody booking a car. `isLoaded` says which of the two is in play.
 */

const ServerConfigContext = createContext(null);

/** Shapes the raw config into the questions screens actually ask. */
function toCapabilities(config) {
  const features = config?.features || {};
  const otp = config?.otp || {};
  const hire = config?.hire || {};
  const upi = config?.upi || {};

  const onlinePaymentMode = features.onlinePaymentMode || null;

  return {
    isLoaded: Boolean(config),

    appName: config?.appName || 'PP Track',

    /** What the customer may choose now - not the full historical enum. */
    paymentMethods: config?.paymentMethods?.length
      ? config.paymentMethods
      : [PAYMENT_METHOD.CASH],
    paymentMethodLabels: config?.paymentMethodLabels || null,

    onlinePaymentMode,
    hasOnlinePayments: Boolean(features.onlinePayments) && Boolean(onlinePaymentMode),
    /** A direct UPI transfer: we collect a reference, an admin confirms it. */
    usesDirectUpi: onlinePaymentMode === 'upi',
    /** A gateway checkout: the backend verifies the capture itself. */
    usesGateway: onlinePaymentMode === 'razorpay',
    paymentNeedsVerification: Boolean(features.paymentNeedsVerification),
    upiPayeeVpa: upi.vpa || null,
    upiPayeeName: upi.name || null,

    cancellationReasons: config?.cancellationReasons?.length
      ? config.cancellationReasons
      : CANCELLATION_REASONS,

    otpLength: Number(otp.length) || 6,
    otpResendCooldownSeconds: Number(otp.resendCooldownSeconds) || 30,

    hireMinDays: Number(hire.minDays) || HIRE_LIMITS.MIN_DAYS,
    hireMaxDays: Number(hire.maxDays) || HIRE_LIMITS.MAX_DAYS,
    hireMaxAdvanceDays: Number(hire.maxAdvanceDays) || HIRE_LIMITS.MAX_ADVANCE_DAYS,

    smsOtp: Boolean(features.smsOtp),
    emailDelivery: Boolean(features.emailDelivery),
    pushNotifications: Boolean(features.pushNotifications),
    realtimeUpdates: features.realtimeUpdates !== false,
    routeAccurateDistances: Boolean(features.routeAccurateDistances),
    scheduledBookings: features.scheduledBookings !== false,

    /** Label a payment method with the server's wording where it sent one. */
    labelForPaymentMethod(method) {
      return config?.paymentMethodLabels?.[method] || fallbackPaymentMethodLabel(method);
    },
  };
}

export function ServerConfigProvider({ children }) {
  const [config, setConfig] = useState(() => getCachedAppConfig());

  useEffect(() => {
    if (config) return undefined;

    let cancelled = false;
    fetchAppConfig()
      .then((fresh) => {
        if (!cancelled) setConfig(fresh);
      })
      .catch(() => {
        // Deliberately silent: every consumer has a working fallback, and a
        // banner about a config call would mean nothing to a customer.
      });

    return () => {
      cancelled = true;
    };
  }, [config]);

  const value = useMemo(() => toCapabilities(config), [config]);

  return <ServerConfigContext.Provider value={value}>{children}</ServerConfigContext.Provider>;
}

export function useServerConfig() {
  const value = useContext(ServerConfigContext);
  // Usable before the provider mounts (and in isolation), so a component is
  // never crashed by the absence of a configuration call.
  return value || toCapabilities(getCachedAppConfig());
}
