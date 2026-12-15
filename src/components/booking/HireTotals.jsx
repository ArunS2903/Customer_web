import { formatDays, formatMoney } from '../../lib/format';
import { InfoList, InfoRow } from '../ui/Card';

/**
 * The itemised cost of a hire, exactly as the server quoted it.
 *
 * Every figure comes from the quote - the daily rate, the day count, the hire
 * charge, the deposit and the amount due. Nothing is multiplied here, which is
 * what keeps the number shown and the number charged the same number.
 *
 * The deposit is listed separately and explained, because it is refundable and
 * a customer reading one combined total would think the hire cost more than it
 * does.
 */
export function HireTotals({ hire }) {
  if (!hire) return null;

  const symbol = hire.currencySymbol || '₹';

  return (
    <>
      <InfoList>
        <InfoRow label="Daily rate" value={formatMoney(hire.dailyRate, symbol)} />
        <InfoRow
          label={`Hire charge (${formatDays(hire.days)})`}
          value={formatMoney(hire.hireCharge, symbol)}
        />
        {hire.securityDeposit > 0 ? (
          <InfoRow
            label="Security deposit"
            value={formatMoney(hire.securityDeposit, symbol)}
            hint="Refundable"
          />
        ) : null}
        <InfoRow
          label="Amount due"
          value={formatMoney(hire.amountDue, symbol)}
          emphasised
        />
      </InfoList>

      {hire.securityDeposit > 0 ? (
        <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
          The security deposit of {formatMoney(hire.securityDeposit, symbol)} is
          refundable when the vehicle comes back.
        </p>
      ) : null}
    </>
  );
}
