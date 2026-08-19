/** Geracao de identificadores deterministicos (auditaveis em replay). */

import type { Rng } from './rng.ts';

const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

/**
 * Identificadores de instancia sao gerados a partir do RNG da sessao, e nao de
 * uma fonte global de aleatoriedade: um replay com a mesma seed reproduz os
 * mesmos ids, o que torna trocas e encontros verificaveis pelo servidor.
 */
export function makeId(rng: Rng, prefix: string): string {
  let suffix = '';
  for (let i = 0; i < 10; i += 1) suffix += ALPHABET[rng.int(0, ALPHABET.length - 1)];
  return `${prefix}_${suffix}`;
}
