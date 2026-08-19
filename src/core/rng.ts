/**
 * RNG deterministico.
 *
 * O servidor e a autoridade (briefing sec. 17/29): todo resultado precisa ser
 * reproduzivel a partir de (seed, sequencia de chamadas). Por isso nunca usamos
 * Math.random dentro do motor.
 */

export interface Rng {
  /** Proximo float em [0, 1). */
  next(): number;
  /** Inteiro em [min, max] inclusivo. */
  int(min: number, max: number): number;
  /** Retorna true com a probabilidade dada. */
  chance(probability: number): boolean;
  /** Escolhe um elemento (nao ponderado). */
  pick<T>(items: readonly T[]): T;
  /** Cria um RNG derivado, isolado, a partir de um rotulo estavel. */
  fork(label: string): Rng;
  /** Quantidade de numeros ja consumidos - util para auditoria/replay. */
  readonly draws: number;
}

/** Hash string -> uint32 (FNV-1a), usado para derivar seeds estaveis. */
export function hashSeed(seed: string | number): number {
  const text = String(seed);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** mulberry32: pequeno, rapido e suficientemente uniforme para simulacao de jogo. */
export function createRng(seed: string | number): Rng {
  let state = hashSeed(seed) || 0x9e3779b9;
  let draws = 0;

  const next = (): number => {
    draws += 1;
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const rng: Rng = {
    next,
    int(min: number, max: number): number {
      if (max < min) return min;
      return min + Math.floor(next() * (max - min + 1));
    },
    chance(probability: number): boolean {
      return next() < probability;
    },
    pick<T>(items: readonly T[]): T {
      if (items.length === 0) throw new Error('pick() em lista vazia');
      return items[Math.floor(next() * items.length)] as T;
    },
    fork(label: string): Rng {
      return createRng(`${state}:${label}`);
    },
    get draws(): number {
      return draws;
    },
  };

  return rng;
}

/** Escolha ponderada. Pesos <= 0 sao ignorados. */
export function weightedPick<T>(rng: Rng, entries: readonly { value: T; weight: number }[]): T | null {
  const usable = entries.filter((entry) => entry.weight > 0);
  if (usable.length === 0) return null;
  const total = usable.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = rng.next() * total;
  for (const entry of usable) {
    roll -= entry.weight;
    if (roll <= 0) return entry.value;
  }
  return usable[usable.length - 1]!.value;
}
