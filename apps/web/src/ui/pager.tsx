import { ChevronLeft, ChevronRight } from 'lucide-react';
import { rich, t } from '@/lib/i18n';
import { Button } from '@/ui/button';

const count = new Intl.NumberFormat('en-IN');

interface PagerProps {
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
}

export function Pager({ page, pageCount, onPage }: PagerProps) {
  return (
    <div className="flex items-center gap-2">
      {rich('Page {format} of {format2}', { format: count.format(page), format2: count.format(pageCount) })}
      <Button small icon aria-label={t('Previous page')} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <ChevronLeft size={16} />
      </Button>
      <Button small icon aria-label={t('Next page')} disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
        <ChevronRight size={16} />
      </Button>
    </div>
  );
}
