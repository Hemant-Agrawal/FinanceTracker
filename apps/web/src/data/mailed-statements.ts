import type { MailedStatement } from '@richebutler/contract';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { readMailedStatement, useCloseMailedStatement, useCurrentUser, useMailedStatements } from '@/data/api';
import { keepStatement, useFilePasswords } from '@/data/statements';
import { withPassword } from '@/lib/with-password';
import { dematRows, isDemat } from '@/lib/demat-rows';
import { requestFile } from '@/lib/http';
import { readPdf } from '@/lib/open-pdf';
import { withoutPersonalDetails } from '@/lib/pdf-rows';

/** On which page it is imported by hand. */
export const kindOf = ({ sender }: Pick<MailedStatement, 'sender'>): 'cas' | 'demat' =>
  /(^|\.)(cdsl\w*|nsdl)\./.test(sender) ? 'demat' : 'cas';

const fetchFile = (id: string) => requestFile(`/gmail/statements/${id}/file`, 'CAS.pdf');

/** Each is tried once with the same passwords, so one that cannot be read is not fetched again and again. */
const tried = new Set<string>();

/**
 * Reads new investment statements from Gmail while the app is open, with the passwords that were saved. The
 * server decides whether one fits what is here, and holds it otherwise.
 */
export function useMailedStatementReader(): void {
  const { features } = useCurrentUser();
  const isOn = features.gmail && features.investments;
  const passwords = useFilePasswords(isOn).data;
  const { data } = useMailedStatements(isOn);
  const client = useQueryClient();
  useEffect(() => {
    const known = passwords?.map(item => `${item.id}${item.savedAt}`).join() ?? '';
    const next = data?.filter(item => item.status === 'found' && !tried.has(`${item.id} ${known}`)) ?? [];
    if (next.length === 0 || !passwords?.some(item => item.hasPassword)) return;
    const readAll = async () => {
      for (const item of next) {
        const attempt = `${item.id} ${known}`;
        if (tried.has(attempt)) continue;
        tried.add(attempt);
        try {
          const file = await fetchFile(item.id);
          const { content: all } = await withPassword(password => readPdf(file, password), '');
          const rows = isDemat(all) ? dematRows(all) : withoutPersonalDetails(all);
          if (rows.length === 0) continue;
          const { imports } = await readMailedStatement(item.id, rows);
          for (const id of imports) await keepStatement(file, { holdings: id });
          await client.invalidateQueries();
        } catch {
          // Without a password that fits, it stays under To check, where it is asked for.
        }
      }
    };
    void readAll();
  }, [data, passwords, client]);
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
