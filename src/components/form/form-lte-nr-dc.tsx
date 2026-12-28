import {
  component$,
  useComputed$,
  useSignal,
  useStore,
  $,
  useTask$,
} from '@builder.io/qwik';
import Button from '../input/button';
import type { Throughput, UlTxSwitchPair } from '~/@types/layer-nr';
import { calculateUlTxSwitchReduction } from '~/helpers/calculator';
import Throughtput from '../feature/throughtput';
import LayerLte from '../feature/layer-lte';
import LayerNr from '../feature/layer-nr';
import Title from '../header/title';
import ShareButton from '../feature/share-button';
import { MAX_CARDS } from '~/helpers/share';
import { useShareLoad } from '~/helpers/use-shared';
import type { SharedValues } from '~/helpers/share-schema';

export default component$(() => {
  const count = useSignal(0);
  const type: ('lte' | 'nr')[] = useStore([]);
  const speeds: Throughput[] = useStore([]);
  const ulTxSwitchPairs: UlTxSwitchPair[] = useStore([]);
  const txReductions: number[] = useStore([]);
  const deleted = useStore<number[]>([]);
  const values: SharedValues[] = useStore([]);

  const totalSpeed = useComputed$(() => {
    return speeds.reduce(
      (prev, curr) => {
        const newTput = { dl: 0, ul: 0 };
        newTput.dl = prev.dl + curr.dl;
        newTput.ul = prev.ul + curr.ul;
        return newTput;
      },
      { dl: 0, ul: 0 },
    );
  });
  const totalTxReduction = useComputed$(() =>
    txReductions.reduce((total, reduction) => total + reduction, 0),
  );

  const txReduction = useComputed$(() => {
    let txReduction = { id: -1, txReduction: 0 };

    const ulTxSwitchPairsOn = ulTxSwitchPairs.filter(
      (x) => x.on && x.airtime > 0,
    );

    if (ulTxSwitchPairsOn.length > 2) {
      alert('More than 2 Ul Tx Switch Band Pairs not supported');
      return txReduction;
    }

    const twoTdd = ulTxSwitchPairsOn.filter((x) => x.tddPeriodicity != null);

    if (twoTdd.length > 1) {
      alert('TDD + TDD Ul Tx Switch not supported');
      return txReduction;
    }

    if (ulTxSwitchPairsOn.length == 2) {
      if (ulTxSwitchPairsOn.every((x) => x.mimo == 1)) {
        alert('1T + 1T Ul Tx Switch not supported');
        return txReduction;
      }

      txReduction = calculateUlTxSwitchReduction(
        ulTxSwitchPairsOn[0],
        ulTxSwitchPairsOn[1],
      );
    }
    return txReduction;
  });

  useTask$(({ track }) => {
    track(() => txReduction.value);

    for (let i = 0; i < txReductions.length; i++) {
      if (i == txReduction.value.id) {
        txReductions[i] = txReduction.value.txReduction;
      } else {
        txReductions[i] = 0;
      }
    }
  });

  const add = $((rat: 'lte' | 'nr', card: SharedValues = {}) => {
    type.push(rat);
    values.push(card);
    count.value++;
    speeds.push({ dl: 0, ul: 0 });
    ulTxSwitchPairs.push({
      id: count.value - 1,
      on: false,
      mimo: 1,
      airtime: 1,
      tddPeriodicity: null,
      throughput: 1,
    });
    txReductions.push(0);
  });

  const remove = $((index: number) => {
    deleted.push(index);
    speeds[index] = { dl: 0, ul: 0 };
    ulTxSwitchPairs[index] = {
      id: index,
      on: false,
      mimo: 1,
      airtime: 1,
      tddPeriodicity: null,
      throughput: 1,
    };
    txReductions[index] = 0;
  });

  useShareLoad(
    ['lte', 'nr'],
    $(async (cards) => {
      for (const card of cards) {
        await add(card.rat as 'lte' | 'nr', card.values);
      }
    }),
  );

  return (
    <>
      <Title text="LTE-NR DC Throughput" addClasses="text-3xl" />
      <div class="p-2">
        <Throughtput
          class="text-center text-2xl leading-9 font-bold"
          dl={totalSpeed.value.dl}
          ul={totalSpeed.value.ul - totalTxReduction.value}
          dlUlSeparator="/"
          iconSize={22}
          iconStroke={2.4}
        />
        {[...Array(count.value).keys()]
          .filter((it) => !deleted.includes(it))
          .map(
            (value) =>
              (type[value] == 'lte' && (
                <div key={`lte-${value}`}>
                  <LayerLte
                    speed={speeds[value]}
                    values={values[value]}
                    onDelete$={() => remove(value)}
                  />
                </div>
              )) || (
                <div key={`nr-${value}`}>
                  <LayerNr
                    speed={speeds[value]}
                    values={values[value]}
                    ulTxSwitchPair={ulTxSwitchPairs[value]}
                    txReduction={txReductions[value]}
                    onDelete$={() => remove(value)}
                  />
                </div>
              ),
          )}
        <div class="flex flex-wrap gap-x-4 px-4">
          <Button
            type="button"
            label="Add LTE"
            disabled={count.value - deleted.length >= MAX_CARDS}
            onClick$={() => add('lte')}
          />
          <Button
            type="button"
            label="Add NR"
            disabled={count.value - deleted.length >= MAX_CARDS}
            onClick$={() => add('nr')}
          />
          <ShareButton
            rats={['lte', 'nr']}
            values={values}
            deleted={deleted}
            types={type}
          />
        </div>
      </div>
    </>
  );
});
