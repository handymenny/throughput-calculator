import { component$, useSignal, useTask$ } from '@builder.io/qwik';
import Button from '../input/button';
import { SHARE_PREFIX, encodeShare } from '~/helpers/share';
import { type Rat, type SharedValues, parseCard } from '~/helpers/share-schema';

interface Props {
  rats: Rat[];
  /** Values of every card, deleted ones included */
  values: SharedValues[];
  deleted: number[];
  /** RAT of every card, if the page has more than one */
  types?: Rat[];
}

export default component$(({ rats, values, deleted, types }: Props) => {
  const copied = useSignal(false);
  const timer = useSignal<number>();

  useTask$(({ cleanup }) => {
    cleanup(() => clearTimeout(timer.value));
  });

  return (
    <>
      <Button
        type="button"
        label="Copy link"
        disabled={values.length == deleted.length}
        onClick$={async () => {
          const cards = values
            .map((card, i) => ({
              rat: types?.[i] ?? rats[0],
              values: { ...card },
            }))
            .filter((_, i) => !deleted.includes(i));
          const invalid = cards.findIndex((card) => !parseCard(card, rats));
          if (invalid >= 0) {
            alert(
              `A link can't be made: check the values of card ${invalid + 1}, hidden ones too`,
            );
            return;
          }
          const encoded = await encodeShare(cards, rats);
          if (encoded === null) {
            alert("A link can't be made: it would be too long, remove a card");
            return;
          }
          const { origin, pathname } = window.location;
          const url = origin + pathname + SHARE_PREFIX + encoded;

          // A reload keeps what has been copied, not the link that was opened
          history.replaceState(history.state, '', url);

          try {
            await navigator.clipboard.writeText(url);
            copied.value = true;
            clearTimeout(timer.value);
            timer.value = window.setTimeout(() => (copied.value = false), 2000);
          } catch {
            // Not allowed, let the user copy it
            prompt('Copy the link', url);
          }
        }}
      />
      {/* Always in the page, screen readers announce the text when it changes */}
      <div role="status" class="pointer-events-none fixed top-16 right-4 z-10">
        {copied.value && (
          <p class="bg-black px-4 py-2 text-white shadow-lg md:px-6 md:py-3 md:text-xl dark:bg-zinc-800 dark:inset-ring dark:inset-ring-zinc-600">
            Link copied
          </p>
        )}
      </div>
    </>
  );
});
