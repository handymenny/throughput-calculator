import { type Rat, type SharedCard, parseCard } from './share-schema';

// A link is #s=<base64url(deflate-raw(JSON))>
export const SHARE_PREFIX = '#s=';

const VERSION = 1;
export const MAX_CARDS = 32;
// Far more than 32 cards need. It also limits the decompressed size to about 6 MB
const MAX_ENCODED_LENGTH = 8 * 1024;

function pipe(data: BlobPart, stream: CompressionStream | DecompressionStream) {
  return new Response(new Blob([data]).stream().pipeThrough(stream));
}

function parseCards(cards: unknown, rats: Rat[]): SharedCard[] | null {
  if (!Array.isArray(cards) || !cards.length || cards.length > MAX_CARDS) {
    return null;
  }
  const parsed = cards.map((card) => parseCard(card, rats));
  return parsed.includes(null) ? null : (parsed as SharedCard[]);
}

/** Null if the cards can't be opened by a link */
export async function encodeShare(cards: SharedCard[], rats: Rat[]) {
  const parsed = parseCards(cards, rats);
  if (parsed === null) return null;

  const json = JSON.stringify({ v: VERSION, cards: parsed });
  const compressed = pipe(json, new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await compressed.arrayBuffer());

  // At most 32 cards of known keys, few enough to be spread into the arguments
  const encoded = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
  return encoded.length > MAX_ENCODED_LENGTH ? null : encoded;
}

/** Null if the link isn't valid */
export async function decodeShare(
  encoded: string,
  rats: Rat[],
): Promise<SharedCard[] | null> {
  if (encoded.length > MAX_ENCODED_LENGTH) return null;
  try {
    const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'));
    const data = await pipe(
      Uint8Array.from(binary, (char) => char.charCodeAt(0)),
      new DecompressionStream('deflate-raw'),
    ).json();
    return data?.v === VERSION ? parseCards(data.cards, rats) : null;
  } catch {
    return null;
  }
}
