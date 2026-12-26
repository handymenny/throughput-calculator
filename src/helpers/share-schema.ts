import { getBwsSupported } from './calculator';
import { getBwsSupported as getLteBws } from './calculator-lte';
import { getBwsSupported as getWifiBws, tonesToMHz } from './calculator-wifi';
import type {
  LteDirectionValues,
  LteValues,
  NrDirectionValues,
  NrPatternValues,
  NrValues,
  Prefixed,
  ShareCard,
  WifiValues,
} from '~/@types/share';

export type Rat = ShareCard['rat'];

/** The inputs of a card that differ from their default */
export type SharedValues = Partial<Record<string, string | number>>;

export interface SharedCard {
  rat: Rat;
  values: SharedValues;
}

/** The allowed options of a select, or a number input */
type Rule = readonly string[] | 'number';

/** A rule for each value of the link format, to keep them in sync */
type Rules<T> = {
  [K in keyof T]: T[K] extends number ? 'number' : readonly T[K][];
};

const number = 'number';

// The calculator accepts any number, but some calculations never end with huge ones
const MAX_NUMBER = 100_000;

function range(from: number, to: number) {
  return [...Array(to - from + 1).keys()].map((i) => `${from + i}` as const);
}

/** The same inputs for each prefix, e.g. dl.mod and ul.mod */
function prefixed<P extends string, T>(prefixes: P[], rules: Rules<T>) {
  return Object.fromEntries(
    prefixes.flatMap((prefix) =>
      Object.entries(rules).map(([key, rule]) => [`${prefix}.${key}`, rule]),
    ),
  ) as Rules<Prefixed<P, T>>;
}

const nrBws = [
  ...[0, 1, 2].flatMap((scs) => getBwsSupported('fr1', scs)),
  ...[2, 3, 5, 6].flatMap((scs) => getBwsSupported('fr2', scs)),
];

// Every option of each input, even if it depends on another input: a select
// replaces a value that isn't one of its current options
const nr: Rules<NrValues> = {
  range: ['fr1', 'fr2'],
  duplex: ['FDD', 'TDD', 'SDL', 'SUL'],
  scs: ['0', '1', '2', '3', '5', '6'],
  bw: [...nrBws.map((bw) => `${bw}` as const), 'manual'],
  'dl.mimo': ['1', '2', '3', '4', '6', '7', '8'],
  'ul.mimo': ['1', '2'],
  'ul.waveform': ['true', 'false'],
  aggregate: ['dl-ul', 'dl-ul-tx-switch', 'dl', 'ul', 'ul-tx-switch', 'none'],
  ...prefixed<'dl' | 'ul', NrDirectionValues>(['dl', 'ul'], {
    rb: number,
    mod: ['1', '2', '4', '6', '8', '10', '-1', '-2'],
    mcsTable: [
      'qam64',
      'qam256',
      'qam64LowSE',
      'qam1024',
      'dftQam64',
      'dftQam64LowSE',
    ],
    mcsIndex: range(0, 31),
    modOrder: ['1', '2', '4', '6', '8', '10'],
    codeRate: number,
    dmrsType: ['1-1', '2-1', '1-2', '2-2', '-1'],
    dmrsPos: number,
    dmrsRes: number,
    symbols: number,
    xoh: ['0', '6', '12', '18'],
  }),
  'oh.type': ['max-data-rate', 'tbs'],
  'tdd.mode': ['percent', 'pattern', 'pattern12'],
  'tdd.flex': ['guard', 'dl', 'ul'],
  'tdd.dlPct': number,
  'tdd.ulPct': number,
  ...prefixed<'p1' | 'p2', NrPatternValues>(['p1', 'p2'], {
    periodicity: ['0.5', '0.625', '1', '1.25', '2', '2.5', '3', '4', '5', '10'],
    dlSlots: number,
    ulSlots: number,
    dlSymbols: number,
    ulSymbols: number,
  }),
};

const lte: Rules<LteValues> = {
  duplex: ['FDD', 'TDD', 'SDL'],
  bw: [...getLteBws(), 'manual'],
  'dl.mimo': ['1', '2', '3', '4'],
  aggregate: ['dl-ul', 'dl', 'ul', 'none'],
  ...prefixed<'dl' | 'ul', LteDirectionValues>(['dl', 'ul'], {
    rb: number,
    mod: ['2', '4', '6', '8', '9', '10', '-1'],
    mcsTable: [
      'qam64pdsch',
      'qam256pdsch',
      'qam1024pdsch',
      'bit6pdsch',
      'qam64pusch',
      'qam256pusch',
    ],
    // Some indexes have alternatives, e.g. 27-1
    mcsIndex: [...range(0, 63), '27-1', '27-2', '28-1'],
  }),
  'tdd.mode': ['percent', 'tddconfig'],
  'tdd.config': range(0, 6),
  'tdd.special': range(0, 10),
  'tdd.dlPct': number,
  'tdd.ulPct': number,
};

const wifi: Rules<WifiValues> = {
  standard: ['ht', 'vht', 'he', 'eht'],
  // In MHz, 802.11be has all the bandwidths of the other standards
  bw: getWifiBws('eht').map((tones) => `${tonesToMHz(tones) ?? 0}` as const),
  mimo: range(1, 8),
  mcs: range(-1, 13),
  mod: ['1', '2', '4', '6', '8', '10', '12'],
  codeRate: ['0.5', '0.6666666666666666', '0.75', '0.8333333333333334'],
  gi: ['short', 'medium', 'long'],
  overhead: number,
};

const schema: Record<Rat, Record<string, Rule>> = { lte, nr, wifi };

export type SharedKey = keyof NrValues | keyof LteValues | keyof WifiValues;

function isAllowed(rule: Rule, value: unknown): value is string | number {
  if (Array.isArray(rule)) {
    return typeof value == 'string' && rule.includes(value);
  }
  return typeof value == 'number' && Math.abs(value) <= MAX_NUMBER;
}

/**
 * Check a card that can contain anything, return a copy with only known keys.
 * Null if a key or a value isn't known.
 */
export function parseCard(card: unknown, rats: Rat[]): SharedCard | null {
  if (typeof card != 'object' || card === null) return null;
  const { rat, values } = card as Record<string, unknown>;
  if (!rats.includes(rat as Rat)) return null;
  if (typeof values != 'object' || values === null || Array.isArray(values)) {
    return null;
  }

  const rules = schema[rat as Rat];
  const copy: SharedValues = {};
  for (const [key, value] of Object.entries(values)) {
    // Not "in", keys like "constructor" would be found
    if (!Object.hasOwn(rules, key) || !isAllowed(rules[key], value)) {
      return null;
    }
    copy[key] = value;
  }
  return { rat: rat as Rat, values: copy };
}
