import { component$, useSignal } from '@builder.io/qwik';
import { Link } from '@builder.io/qwik-city';

interface Props {
  title?: string;
  description?: string;
  url?: string;
}

export default component$((props: Props) => {
  const { description, title, url } = props;
  const outputRef = useSignal<Element>();

  return (
    <Link
      class={
        'my-2 flex h-[150px] w-full overflow-hidden bg-black p-2 text-center text-lg text-white focus:ring-3 focus:ring-gray-400 focus:outline-hidden dark:bg-zinc-800 dark:inset-ring dark:inset-ring-zinc-600'
      }
      ref={outputRef}
      href={url}
    >
      <div class={'m-auto wrap-break-word'}>
        <span>{title}</span>
        {title && description && <br />}
        <span>{description}</span>
      </div>
    </Link>
  );
});
