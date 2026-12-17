/** One searchable icon: its id and its lowercase, dash-separated name. */
export interface SearchEntry {
  id: string;
  name: string;
}

const EXACT = 0;
const NAME_PREFIX = 1;
const WORD_PREFIX = 2;
const INSIDE = 3;

function rank(name: string, token: string): number | null {
  if (name === token) return EXACT;
  if (name.startsWith(token)) return NAME_PREFIX;
  const at = name.indexOf(token);
  if (at === -1) return null;
  return name[at - 1] === '-' ? WORD_PREFIX : INSIDE;
}

/**
 * Finds the icons whose name contains every word of the query. Better matches come
 * first: the whole name, then the start of the name, then the start of a word; ties go
 * to the shorter name, which is usually the plainer icon. An empty query returns
 * everything in its original order.
 */
export function searchIcons(entries: readonly SearchEntry[], query: string): SearchEntry[] {
  const tokens = query.toLowerCase().split(/[\s-]+/).filter((token) => token.length > 0);
  if (tokens.length === 0) return [...entries];

  const found: { entry: SearchEntry; score: number }[] = [];
  for (const entry of entries) {
    let score = 0;
    let matched = true;
    for (const token of tokens) {
      const tokenRank = rank(entry.name, token);
      if (tokenRank === null) {
        matched = false;
        break;
      }
      score += tokenRank;
    }
    if (matched) found.push({ entry, score });
  }
  found.sort((a, b) => a.score - b.score || a.entry.name.length - b.entry.name.length || a.entry.name.localeCompare(b.entry.name));
  return found.map((item) => item.entry);
}
