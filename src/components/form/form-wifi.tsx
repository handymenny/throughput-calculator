import {
  component$,
  useComputed$,
  useSignal,
  useStore,
  $,
} from '@builder.io/qwik';
import Button from '../input/button';
import type { Throughput } from '~/@types/layer-lte';
import Throughtput from '../feature/wifi/throughtput';
import LayerWifi from '../feature/wifi/layer-wifi';
import Title from '../header/title';
import ShareButton from '../feature/share-button';
import { MAX_CARDS } from '~/helpers/share';
import { useShareLoad } from '~/helpers/use-shared';
import type { SharedValues } from '~/helpers/share-schema';

export default component$(() => {
  const count = useSignal(1);
  const speeds: Throughput[] = useStore([{ dl: 0, ul: 0 }]);
  const deleted = useStore<number[]>([]);
  const values: SharedValues[] = useStore([{}]);

  const totalSpeed = useComputed$(() => {
    console.log('calculate speed');
    return speeds.reduce((prev, curr) => {
      const newTput = { dl: 0, ul: 0 };
      newTput.dl = prev.dl + curr.dl;
      newTput.ul = prev.ul + curr.ul;
      return newTput;
    });
  });

  const add = $((card: SharedValues = {}) => {
    values.push(card);
    count.value++;
    speeds.push({ dl: 0, ul: 0 });
  });

  const remove = $((index: number) => {
    deleted.push(index);
    speeds[index] = { dl: 0, ul: 0 };
  });

  useShareLoad(
    ['wifi'],
    $(async (cards) => {
      // Replace the default card
      await remove(0);
      for (const card of cards) await add(card.values);
    }),
  );

  return (
    <>
      <Title text="WiFi Throughput" addClasses="text-3xl" />
      <div class="p-2">
        <Throughtput
          class="text-center text-2xl leading-9 font-bold"
          dl={totalSpeed.value.dl}
          ul={totalSpeed.value.ul}
          dlUlSeparator="/"
          iconSize={22}
          iconStroke={2.4}
        />
        {[...Array(count.value).keys()]
          .filter((it) => !deleted.includes(it))
          .map((value) => (
            <div key={`nr-${value}`}>
              <LayerWifi
                speed={speeds[value]}
                values={values[value]}
                onDelete$={() => remove(value)}
              />
            </div>
          ))}
        <div class="flex flex-wrap gap-x-4 px-4">
          <Button
            type="button"
            label="Add"
            disabled={count.value - deleted.length >= MAX_CARDS}
            onClick$={() => add()}
          />
          <ShareButton rats={['wifi']} values={values} deleted={deleted} />
        </div>
      </div>
    </>
  );
});
