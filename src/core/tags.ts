/**
 * Indice de tags.
 *
 * Sec. 8: em vez de programar cada combinacao, o motor pergunta "quais tags
 * estao presentes agora?" e as regras genericas fazem o resto. O indice guarda
 * tambem a FONTE de cada tag, para que a pista narrativa possa dizer de onde a
 * reacao veio sem revelar formulas.
 */

import type { Tag, TagIndex, TagSource } from '../model/types.ts';

export function createTagIndex(entries: readonly { tags: readonly Tag[]; source: TagSource }[]): TagIndex {
  const map = new Map<Tag, TagSource[]>();
  for (const entry of entries) {
    for (const tag of entry.tags) {
      const list = map.get(tag);
      if (list) list.push(entry.source);
      else map.set(tag, [entry.source]);
    }
  }

  return {
    has: (tag) => map.has(tag),
    count: (tag) => map.get(tag)?.length ?? 0,
    sources: (tag) => [...(map.get(tag) ?? [])],
    all: () => [...map.keys()].sort(),
  };
}

export const EMPTY_TAG_INDEX: TagIndex = createTagIndex([]);
