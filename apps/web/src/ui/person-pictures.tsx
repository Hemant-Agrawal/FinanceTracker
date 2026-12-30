import { createContext, use, useMemo, type ReactNode } from 'react';
import { usePictures } from '@/data/api';

const PicturesContext = createContext<ReadonlyMap<string, string>>(new Map());

/** The pictures of everyone this person shares something with, found by name, because lists hold names. */
export function PersonPictures({ children }: { children: ReactNode }) {
  const { data } = usePictures();
  const pictures = useMemo(
    () =>
      new Map(
        data?.map(({ userId, name, version }) => [name, `/api/pictures/${encodeURIComponent(userId)}?v=${version}`])
      ),
    [data]
  );
  return <PicturesContext value={pictures}>{children}</PicturesContext>;
}

/** Empty on pages before the login, and for everyone without a picture. */
export const usePersonPicture = (name: string) => use(PicturesContext).get(name);
