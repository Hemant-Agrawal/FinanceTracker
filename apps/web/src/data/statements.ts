import type { FilePassword, FilePasswordInput, StatementFile } from '@richebutler/contract';
import { useQuery } from '@tanstack/react-query';
import { useChange } from '@/data/api';
import { request } from '@/lib/http';
import { openPasswords } from '@/lib/with-password';

// The original files of statements, and the passwords that open them.

/** What a file belongs to: an import, an import of holdings, or an account whose value came from it. */
export type StatementLink = { import: string } | { holdings: string } | { account: string };

export const useStatements = (account?: string) =>
  useQuery({
    queryKey: ['statements', account],
    queryFn: () => request<StatementFile[]>('GET', `/statements${account ? `?account=${account}` : ''}`),
  });
export const useStatementOf = (transactionId: string, isImported: boolean) =>
  useQuery({
    queryKey: ['statement-of', transactionId],
    queryFn: () =>
      request<{ statement: Pick<StatementFile, 'id' | 'name' | 'isLocked'> | null }>(
        'GET',
        `/transactions/${transactionId}/statement`
      ),
    enabled: isImported,
  });

/** Sent as plain bytes, exactly as it was chosen. The server finds out what it is. */
export const keepStatement = (file: File, link: StatementLink) =>
  request<{ id: string }>(
    'POST',
    `/statements?${new URLSearchParams({ name: file.name, ...link })}`,
    new Blob([file], { type: 'application/octet-stream' })
  );
export const useKeepStatement = () =>
  useChange(({ file, link }: { file: File; link: StatementLink }) => keepStatement(file, link));
export const useRemoveStatement = () => useChange((id: string) => request('DELETE', `/statements/${id}`));

export const useFilePasswords = (enabled = true) =>
  useQuery({
    queryKey: ['file-passwords'],
    queryFn: () => request<FilePassword[]>('GET', '/file-passwords'),
    enabled,
  });
export const useSavePassword = () =>
  useChange((body: FilePasswordInput) => request<{ id: string }>('POST', '/file-passwords', body));
/**
 * Keeps a password that opened a file. Two people have a CAS each and one bank can use several passwords, so a label
 * that is taken gets a number, and nothing that was saved is replaced.
 */
export const useRememberPassword = () =>
  useChange(async ({ label, password }: { label: string; password: string }) => {
    const [saved, opened] = await Promise.all([request<FilePassword[]>('GET', '/file-passwords'), openPasswords()]);
    if (opened.some(item => item.password === password)) return;
    const taken = new Set(saved.map(item => item.label.toLowerCase()));
    let free = label;
    for (let number = 2; taken.has(free.toLowerCase()); number++) free = `${label} ${number}`;
    await request('POST', '/file-passwords', { label: free, password, hint: null } satisfies FilePasswordInput);
  });
export const useRemovePassword = () => useChange((id: string) => request('DELETE', `/file-passwords/${id}`));
