import { component$ } from '@builder.io/qwik';
import { Link } from '@builder.io/qwik-city';
import { InfoIcon } from 'qwik-feather-icons';
import ThemeToggle from './theme-toggle';

export default component$(() => {
  const credit = import.meta.env.PUBLIC_CREDIT;
  const creditUrl = import.meta.env.PUBLIC_CREDIT_URL;
  const basePath = import.meta.env.PUBLIC_BASE_PATH || '/';

  const creditLink = (css = '') => (
    <a
      class={`text-white hover:underline active:underline ${css}`}
      href={creditUrl}
      target="_blank"
    >
      {credit}
    </a>
  );

  return (
    <header class="flex items-center justify-between gap-x-3 bg-black px-5 py-2 dark:bg-zinc-950">
      <div>
        <Link
          class="text-xl text-white hover:underline active:underline"
          href={basePath}
          title="Home page"
        >
          Throughput Calculator
        </Link>
      </div>
      <div class="flex items-center gap-x-3">
        {/* Small screens have no room for the credit */}
        {credit && (
          <>
            <span class="max-sm:hidden">{creditLink('text-xl')}</span>
            <button
              type="button"
              class="text-white focus:ring-3 focus:ring-gray-400 focus:outline-hidden sm:hidden"
              title="Info"
              aria-label="Info"
              popovertarget="header-info"
            >
              <InfoIcon />
            </button>
            <div
              id="header-info"
              popover="auto"
              class="fixed inset-auto top-12 right-5 max-w-[calc(100vw-2.5rem)] border-2 border-solid border-gray-500 bg-black px-4 py-2 text-white sm:hidden dark:border-zinc-600 dark:bg-zinc-950"
            >
              <p class="my-1">{creditLink()}</p>
            </div>
          </>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
});
