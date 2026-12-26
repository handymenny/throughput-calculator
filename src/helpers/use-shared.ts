import {
  type QRL,
  type Signal,
  $,
  createContextId,
  useContext,
  useOnWindow,
  useSignal,
  useTask$,
  useVisibleTask$,
} from '@builder.io/qwik';
import { SHARE_PREFIX, decodeShare } from './share';
import type { Rat, SharedCard, SharedKey, SharedValues } from './share-schema';

/** Provided by each card */
export const SharedContext = createContextId<SharedValues>('shared-values');

/**
 * A signal of a user input that is part of the shared links. It starts from the
 * value of the link, if any.
 *
 * Links don't contain the defaults: changing one changes what old links mean. It
 * must be one of the options of the input, or it's replaced and always shared.
 */
export function useShared(key: SharedKey, initial: number): Signal<number>;
export function useShared<T extends string>(
  key: SharedKey,
  initial: T,
): Signal<T>;
export function useShared(key: SharedKey, initial: string | number) {
  const values = useContext(SharedContext);
  const signal = useSignal(() => values[key] ?? initial);

  useTask$(({ track }) => {
    const value = track(() => signal.value);
    // Only what differs from the default, to keep the links short.
    // This runs during the server rendering too, the values are serialized.
    if (value === initial) delete values[key];
    else values[key] = value;
  });

  return signal;
}

/** Add the cards of the link when the page is opened */
export function useShareLoad(
  rats: Rat[],
  load$: QRL<(cards: SharedCard[]) => void>,
) {
  // The site is static, so the link can be read only in the browser
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    async () => {
      const { hash } = window.location;
      if (!hash.startsWith(SHARE_PREFIX)) return;
      const cards = await decodeShare(hash.slice(SHARE_PREFIX.length), rats);
      if (cards === null) {
        alert("This link is not valid, the calculation wasn't loaded");
        return;
      }
      await load$(cards);
    },
    { strategy: 'document-ready' },
  );

  // A link pasted in the same tab only changes the hash
  useOnWindow(
    'hashchange',
    $(() => {
      if (window.location.hash.startsWith(SHARE_PREFIX)) {
        window.location.reload();
      }
    }),
  );
}
