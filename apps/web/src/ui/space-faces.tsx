import { useCurrentUser, usePeopleOf } from '@/data/api';
import { useChooseSpace, useChosenSpace } from '@/data/space';
import { t } from '@/lib/i18n';
import { AvatarStack } from '@/ui/avatar';
import { FilterPill } from '@/ui/filter-pill';
import { Hint } from '@/ui/hint';

/** Whose it is, by faces: only yours, or everyone in a family. Someone with a single space has nothing to choose. */
export function SpaceFaces() {
  const { spaces } = useCurrentUser();
  const peopleOf = usePeopleOf();
  const chosen = useChosenSpace();
  const choose = useChooseSpace();
  if (spaces.length < 2) return null;
  return spaces.map(space => {
    const on = chosen === space.id;
    const people = peopleOf(space.id);
    const label = space.kind === 'private' ? t('Only you') : space.name;
    return (
      <Hint key={space.id} text={people.join(', ')}>
        <FilterPill toggles on={on} onClick={() => choose(on ? 'all' : space.id)}>
          <span className="-ml-2">
            <AvatarStack names={people} shown={3} />
          </span>
          {label}
        </FilterPill>
      </Hint>
    );
  });
}
