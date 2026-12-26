import {
  type Signal,
  component$,
  useId,
  useVisibleTask$,
  useSignal,
} from '@builder.io/qwik';

interface Props {
  label?: string;
  placeholder?: string;
  name?: string;
  disabled?: boolean;
  hidden?: boolean;
  min?: number;
  max?: number;
  selectedValue?: Signal<number>;
  labelClass?: string;
  step?: number;
}

export default component$((props: Props) => {
  const {
    label,
    placeholder,
    selectedValue,
    name,
    disabled,
    hidden,
    min,
    max,
    step,
  } = props;
  const randId = useId();
  const id = `number-input-${randId}`;
  const hiddenCssClass = hidden ? 'hidden' : '';
  const outputRef = useSignal<HTMLInputElement>();

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    () => {
      const select = outputRef.value;
      if (selectedValue != undefined && select != undefined) {
        selectedValue.value = parseFloat(select.value);
      }
    },
    { strategy: 'document-ready' },
  );

  return (
    <div class={`relative flex flex-col ${hiddenCssClass}`}>
      <label
        for={id}
        aria-label={label}
        class={'my-2' + (props.labelClass ? ` ${props.labelClass}` : '')}
      >
        {label}
      </label>
      <input
        type="number"
        id={id}
        placeholder={placeholder}
        value={selectedValue?.value}
        class={
          'appearance-none border-2 border-solid border-gray-500 bg-white p-2 placeholder:text-gray-400 focus:ring-3 focus:ring-gray-400 focus:outline-hidden disabled:bg-gray-300 disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-800 dark:placeholder:text-zinc-400 dark:disabled:bg-zinc-700'
        }
        name={name}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        onInput$={(_, currentTarget) => {
          if (selectedValue == undefined) return;
          const str = currentTarget.value;
          const value = parseFloat(str);
          if (
            !isNaN(value) &&
            str.trim().replaceAll(',', '.') ==
              value.toString().replaceAll(',', '.')
          ) {
            selectedValue.value = value;
          }
        }}
        ref={outputRef}
      />
    </div>
  );
});
