import type { MailedStatement } from '@richebutler/contract';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { readMailedStatement, useCloseMailedStatement, useCurrentUser, useMailedStatements } from '@/data/api';
import { dematRows, isDemat } from '@/lib/demat-rows';
import { dropPassword, keptPassword, type PasswordKind } from '@/lib/file-password';
import { requestFile } from '@/lib/http';
import { PasswordNeeded, readPdf } from '@/lib/open-pdf';
import { withoutPersonalDetails } from '@/lib/pdf-rows';

/** Which password opens it, and on which page it is imported by hand. */
export const kindOf = ({ sender }: Pick<MailedStatement, 'sender'>): PasswordKind =>
  /(^|\.)(cdsl\w*|nsdl)\./.test(sender) ? 'demat' : 'cas';

const fetchFile = (id: string) => requestFile(`/gmail/statements/${id}/file`, 'CAS.pdf');

/** Each is tried once, so one that cannot be read is not fetched again and again. */
const tried = new Set<string>();

/**
 * Reads new investment statements from Gmail while the app is open, with the password kept on this device. The server
 * decides whether one fits what is here, and holds it otherwise.
 */
export function useMailedStatementReader(): void {
  const { id: userId, features } = useCurrentUser();
  const { data } = useMailedStatements(features.gmail && features.investments);
  const client = useQueryClient();
  useEffect(() => {
    const next = data?.filter(item => item.status === 'found' && !tried.has(item.id)) ?? [];
    if (next.length === 0) return;
    const readAll = async () => {
      for (const item of next) {
        const kind = kindOf(item);
        const password = await keptPassword(userId, kind);
        if (password === null || tried.has(item.id)) continue;
        tried.add(item.id);
        try {
          const all = await readPdf(await fetchFile(item.id), password);
          const rows = isDemat(all) ? dematRows(all) : withoutPersonalDetails(all);
          if (rows.length === 0) continue;
          await readMailedStatement(item.id, rows);
          await client.invalidateQueries();
        } catch (error) {
          // Another password from now on. The statement stays under To check, where it is asked for.
          if (error instanceof PasswordNeeded) await dropPassword(userId, kind);
        }
      }
    };
    void readAll();
  }, [data, userId, client]);
}

/** The statement from Gmail that an address such as `?mail=…` names, for the pages that import one by hand. */
export function useMailedFile() {
  const [params, setParams] = useSearchParams();
  const id = params.get('mail');
  const closing = useCloseMailedStatement();
  const { data, error, isLoading } = useQuery({
    queryKey: ['mailed-file', id],
    queryFn: () => fetchFile(id!),
    enabled: id !== null,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
  return {
    file: id ? data : undefined,
    error: id ? error : null,
    isLoading,
    /** Call after it was imported. */
    done: () => {
      if (!id) return;
      closing.mutate({ id, imported: true });
      setParams({}, { replace: true });
    },
  };
}
