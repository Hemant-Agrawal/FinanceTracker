import { SearchX } from 'lucide-react';
import { Link } from 'react-router';
import { Message } from '@/ui/message';
import { t } from '@/lib/i18n';

export function NotFoundPage() {
  return (
    <>
      <h1 className="text-title font-bold">{t('Page not found')}</h1>
      <Message
        icon={SearchX}
        title={t('Nothing lives at this address')}
        action={
          <Link to="/" className="font-semibold text-accent underline underline-offset-4">
            {t('Go to the home page')}
          </Link>
        }
      >
        {t('The link may be old or mistyped.')}
      </Message>
    </>
  );
}
