import type { Attachment, Transaction } from '@richebutler/contract';
import { FileText, Paperclip, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useAddFiles, useAttachments, useRemoveFile, useSetTags, useTags } from '@/data/api';
import { StatementOfEntry } from '@/pages/kept-files';
import { HistoryList } from '@/pages/history-list';
import { Button } from '@/ui/button';
import { Problem } from '@/ui/field';
import { TagInput, TagMark } from '@/ui/tag-input';
import { t } from '@/lib/i18n';

const TYPES = 'image/*,.pdf,application/pdf';

/** Tags and files of a saved transaction. Both can change even when the rest of it is fixed. */
export function EntryExtras({ row }: { row: Transaction }) {
  return (
    <div className="mt-3 flex flex-col gap-4 border-t border-line pt-3">
      <Tags row={row} />
      <Files row={row} />
      <StatementOfEntry id={row.id} isImported={row.addedBy === 'import'} />
      <EntryHistory id={row.id} />
    </div>
  );
}

/** Loaded only when someone looks, because most never do. */
function EntryHistory({ id }: { id: string }) {
  const [isOpen, setOpen] = useState(false);
  return (
    <details onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer font-semibold">{t('History')}</summary>
      <div className="mt-2">{isOpen && <HistoryList filter={{ subject: id }} />}</div>
    </details>
  );
}

function Tags({ row }: { row: Transaction }) {
  const [tags, setTags] = useState(row.tags);
  const known = useTags(row.spaceId).data ?? [];
  const save = useSetTags();
  if (!row.canEdit) {
    if (tags.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1.5">
        {tags.map(name => (
          <TagMark key={name} name={name} />
        ))}
      </div>
    );
  }
  return (
    <div>
      <TagInput
        value={tags}
        known={known.map(item => item.name)}
        onChange={next => {
          setTags(next);
          save.mutate({ id: row.id, tags: next }, { onError: () => setTags(tags) });
        }}
      />
      <Problem error={save.error} />
    </div>
  );
}

function Files({ row }: { row: Transaction }) {
  const files = useAttachments(row.id);
  const add = useAddFiles(row.id);
  const list = files.data ?? [];
  if (!row.canEdit && list.length === 0) return null;
  return (
    <div>
      <p className="mb-1 font-semibold">{t('Files')}</p>
      {list.length > 0 && (
        <ul className="mb-2 grid grid-cols-3 gap-2">
          {list.map(file => (
            <FileTile key={file.id} file={file} canEdit={row.canEdit} />
          ))}
        </ul>
      )}
      {row.canEdit && <PickFiles busy={add.isPending} onPick={picked => add.mutate(picked)} />}
      <Problem error={files.error ?? add.error} />
    </div>
  );
}

function FileTile({ file, canEdit }: { file: Attachment; canEdit: boolean }) {
  const remove = useRemoveFile();
  const address = `/api/files/${file.id}`;
  const isPdf = file.type === 'application/pdf';
  return (
    <li className="relative overflow-hidden rounded-control border border-line">
      <a
        href={address}
        target="_blank"
        rel="noreferrer"
        className="block"
        aria-label={t('Open {name}', { name: file.name })}
      >
        {isPdf ? (
          <span className="flex h-24 flex-col items-center justify-center gap-1 px-2 text-small text-muted">
            <FileText size={22} aria-hidden="true" />
            <span className="max-w-full truncate">{file.name}</span>
          </span>
        ) : (
          <img src={address} alt="" loading="lazy" className="h-24 w-full object-cover" />
        )}
      </a>
      {canEdit && (
        <Button
          small
          icon
          disabled={remove.isPending}
          aria-label={t('Delete {name}', { name: file.name })}
          className="absolute top-1 right-1"
          onClick={() =>
            window.confirm(t('Delete {name}? This cannot be undone.', { name: file.name })) && remove.mutate(file.id)
          }
        >
          <Trash2 size={14} aria-hidden="true" />
        </Button>
      )}
    </li>
  );
}

/** A label that looks like a button, because browsers only open the camera for a real file field. */
export function PickFiles({ busy, onPick }: { busy?: boolean; onPick: (files: File[]) => void }) {
  return (
    <label
      className={`inline-flex h-(--control-h) cursor-pointer items-center gap-1.5 rounded-control border border-line px-3 font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent hover:bg-hover ${busy ? 'opacity-60' : ''}`}
    >
      <Paperclip size={16} aria-hidden="true" />
      {busy ? t('Saving…') : t('Add a photo or PDF')}
      <input
        type="file"
        multiple
        accept={TYPES}
        disabled={busy}
        className="sr-only"
        onChange={event => {
          const input = event.currentTarget;
          const picked = [...(input.files ?? [])];
          // Lets the same file be picked again.
          input.value = '';
          if (picked.length > 0) onPick(picked);
        }}
      />
    </label>
  );
}
