import { type Signal, component$, useSignal, useTask$ } from '@builder.io/qwik';
import SelectInput from '../input/select-input';
import NumberInput from '../input/number-input';
import { getPercentageFromPatterns } from '~/helpers/calculator';
import TddCommonPatternNr from './tdd-common-pattern-nr';
import type {
  FlexSymbolsType,
  TDDCommonPattern,
  TDDRatioMode,
  TDDRatioPercent,
} from '~/@types/layer-nr';
import { useShared } from '~/helpers/use-shared';

interface Props {
  numerology: number;
  selectedValue?: Signal<TDDRatioPercent>;
  hidden?: boolean;
}

export default component$((props: Props) => {
  const { selectedValue, numerology, hidden } = props;
  const selectedTDDRatioMode = useShared<TDDRatioMode>('tdd.mode', 'percent');
  const selectedPattern = useSignal<TDDCommonPattern>({
    periodicity: 0,
    dlSlots: 0,
    dlSymbols: 0,
    ulSlots: 0,
    ulSymbols: 0,
  });
  const selectedPattern2 = useSignal<TDDCommonPattern>({
    periodicity: 0,
    dlSlots: 0,
    dlSymbols: 0,
    ulSlots: 0,
    ulSymbols: 0,
  });
  const selectedFlexSymbols = useShared<FlexSymbolsType>('tdd.flex', 'guard');
  const dlPercentage = useShared('tdd.dlPct', 74);
  const ulPercentage = useShared('tdd.ulPct', 23);

  const tddRatioModes = [
    { label: 'DL/UL %', value: 'percent' },
    { label: 'Common pattern', value: 'pattern' },
    { label: 'Common pattern1 + pattern2', value: 'pattern12' },
  ];

  const flexSymbolsOptions = [
    { label: 'Guard Period', value: 'guard' },
    { label: 'Downlink', value: 'dl' },
    { label: 'Uplink', value: 'ul' },
  ];

  useTask$(({ track }) => {
    track(() => numerology);
    track(() => selectedTDDRatioMode.value);
    track(() => selectedFlexSymbols.value);
    track(() => selectedPattern.value);
    track(() => selectedPattern2.value);
    track(() => dlPercentage.value);
    track(() => ulPercentage.value);

    if (selectedValue == null) return;

    let tddRatio: TDDRatioPercent = {
      dl: 1,
      ul: 1,
      periodicity: 1,
    };

    if (selectedTDDRatioMode.value.startsWith('pattern')) {
      const flexSymbols = selectedFlexSymbols.value;
      const pattern = selectedPattern.value;
      const pattern2 =
        selectedTDDRatioMode.value == 'pattern12'
          ? selectedPattern2.value
          : undefined;

      tddRatio = getPercentageFromPatterns(
        numerology,
        flexSymbols,
        pattern,
        pattern2,
      );
    } else {
      tddRatio.dl = dlPercentage.value / 100;
      tddRatio.ul = ulPercentage.value / 100;
      // Percentage mode has no pattern, so estimate a 10-slot period.
      tddRatio.periodicity = 10 / 2 ** numerology;
    }

    tddRatio.dl = Math.max(0, Math.min(tddRatio.dl, 1));
    tddRatio.ul = Math.max(0, Math.min(tddRatio.ul, 1));

    selectedValue.value = tddRatio;
  });

  return (
    <>
      <SelectInput
        label={'TDD DL/UL ratio'}
        labelClass="text-center"
        options={tddRatioModes}
        selectedValue={selectedTDDRatioMode}
        hidden={hidden}
      />
      <TddCommonPatternNr
        suffix=""
        selectedValue={selectedPattern}
        hidden={hidden || !selectedTDDRatioMode.value.startsWith('pattern')}
      />
      <TddCommonPatternNr
        suffix="2"
        selectedValue={selectedPattern2}
        hidden={hidden || selectedTDDRatioMode.value !== 'pattern12'}
      />
      <SelectInput
        label={'Flex Symbols'}
        labelClass="text-center"
        options={flexSymbolsOptions}
        selectedValue={selectedFlexSymbols}
        hidden={hidden || !selectedTDDRatioMode.value.startsWith('pattern')}
      />

      <NumberInput
        label={'Slots DL %'}
        labelClass="text-center"
        selectedValue={dlPercentage}
        hidden={hidden || selectedTDDRatioMode.value != 'percent'}
        min={0}
        max={100}
      />
      <NumberInput
        label={'Slots UL %'}
        labelClass="text-center"
        selectedValue={ulPercentage}
        hidden={hidden || selectedTDDRatioMode.value != 'percent'}
        min={0}
        max={100}
      />
    </>
  );
});
