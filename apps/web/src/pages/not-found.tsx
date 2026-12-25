import { SearchX } from 'lucide-react';
import { Link } from 'react-router';
import { Message } from '@/ui/message';

export function NotFoundPage() {
  return (
    <>
      <h1 className="text-title font-bold">Page not found</h1>
      <Message
        icon={SearchX}
        title="Nothing lives at this address"
        action={
          <Link to="/" className="font-semibold text-accent underline underline-offset-4">
            Go to Today
          </Link>
        }
      >
        The link may be old or mistyped.
      </Message>
    </>
  );
}
