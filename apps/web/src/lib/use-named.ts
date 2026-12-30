import { useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { findBySlug, isId, slugOf } from '@/lib/slug';

/**
 * The id of what an address such as /accounts/hdfc-savings is about. An address with an id, or with a name from before,
 * is changed to the name of today. Undefined while the list loads, and null when nothing has that name.
 */
export function useNamed(items: { id: string; name: string }[] | undefined): string | null | undefined {
  const { slug = '' } = useParams();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const found = items && findBySlug(items, slug);
  const wanted = found && slugOf(found, items);
  useEffect(() => {
    if (!wanted || wanted === slug) return;
    const base = pathname.slice(0, pathname.lastIndexOf('/'));
    void navigate({ pathname: `${base}/${encodeURIComponent(wanted)}`, search }, { replace: true });
  }, [wanted, slug, pathname, search, navigate]);
  if (found) return found.id;
  // What is no longer on the list can still say why it is gone.
  if (isId(slug)) return slug;
  return items ? null : undefined;
}
