import { EmptyState } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export function NotFoundPage() {
  return (
    <Card>
      <EmptyState
        title="That page does not exist"
        description="The link may be out of date, or the page may have moved."
        action={<Button to="/">Book a vehicle</Button>}
      />
    </Card>
  );
}
