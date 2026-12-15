import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

/**
 * The quick guide, as the app's help sheet gives it.
 *
 * Three steps, because that is how many there actually are, and saying so is
 * the point: somebody who has not booked a vehicle before does not know
 * whether this will take two minutes or twenty, and a numbered list answers
 * that before they start.
 *
 * The last paragraph is the one most worth having: a booking is not confirmed
 * by this website. It is confirmed by the operator, who then assigns a driver.
 * A customer who expects an instant confirmation and gets "Pending" thinks
 * something went wrong.
 */
const STEPS = [
  {
    title: 'Tell us when and where',
    body: 'Your pickup, your drop-off and the dates you need the vehicle. Which vehicles are free depends on those dates, so they come first.',
  },
  {
    title: 'Pick a vehicle',
    body: 'Only the vehicles actually free for your dates are shown. Choosing one prices the hire for exactly your dates - no estimate, the real figure.',
  },
  {
    title: 'Confirm it',
    body: 'Check the total, choose how you want to pay, and confirm. Your vehicle is held from that moment.',
  },
];

export function HelpSheet({ open, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="How booking works"
      description="Three steps, about two minutes."
      footer={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" to="/support" onClick={onClose}>
            Contact the operator
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <ol className="space-y-4">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink dark:text-slate-100">{step.title}</p>
              <p className="mt-0.5 text-sm leading-6 text-slate-600 dark:text-slate-400">
                {step.body}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-5 rounded-lg bg-slate-50 p-3.5 dark:bg-slate-800/60">
        <p className="text-sm font-semibold text-ink dark:text-slate-100">
          What happens after you confirm
        </p>
        <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
          A new booking starts as <strong className="font-semibold">Pending</strong> while the
          operator checks it. They confirm it, assign a driver, and we text you the
          driver's name and number. That is not a delay in the website - it is a
          person at the other end arranging your vehicle.
        </p>
      </div>

      <div className="mt-3 rounded-lg bg-slate-50 p-3.5 dark:bg-slate-800/60">
        <p className="text-sm font-semibold text-ink dark:text-slate-100">About paying</p>
        <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
          Cash on Pay is settled with the operator when your travel is complete.
          An online payment is marked paid only once the operator has confirmed
          it against their bank - so "Awaiting Verification" means they have
          your reference and are checking it, and there is nothing more for you
          to do.
        </p>
      </div>
    </Modal>
  );
}
