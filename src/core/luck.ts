/**
 * Sorte como espaco de possibilidades.
 *
 * Sec. 4/5: Sorte NAO e "mais chance de item raro". Sorte decide QUAIS
 * resultados conseguem existir para este personagem. O resolvedor abaixo
 * trabalha em tres etapas:
 *
 *   1. possibilidade  - quais resultados estao dentro da janela de Sorte
 *   2. padrao         - quais resultados o padrao de Sorte remove ou cria
 *   3. peso           - so entao a probabilidade relativa
 *
 * Sorte negativa nao e "menos sorte": ela abre resultados que jogadores
 * normais nunca encontram (a porta que nao deveria estar ali).
 */

import type { LuckLedgerEntry, LuckPatternId, LuckState, Valence } from '../model/types.ts';
import { weightedPick, type Rng } from './rng.ts';

export interface Possibility<T> {
  id: string;
  value: T;
  weight: number;
  valence: Valence;
  luckWindow?: { min?: number; max?: number };
  commonplace?: boolean;
}

export interface Situation {
  /** 0 = tudo bem, 1 = beira do desastre. Usado por Sorte Ascendente. */
  pressure: number;
  day: number;
  /**
   * Vies por valencia, multiplicado no peso. E como o risco de uma escolha
   * entra na conta: arriscar aumenta o peso do extremo, nao a "chance de dar
   * errado".
   */
  bias?: Partial<Record<Valence, number>>;
}

export interface LuckResolution<T> {
  chosen: Possibility<T> | null;
  /** Resultados que sequer entraram no sorteio, com o motivo. */
  excluded: { id: string; reason: string }[];
  /** Entradas a acrescentar ao livro-razao da Sorte (divida/eco). */
  ledgerAdditions: LuckLedgerEntry[];
  /** Entradas de livro-razao consumidas nesta resolucao. */
  ledgerConsumed: LuckLedgerEntry[];
  /** Explicacao legivel, usada em testes e em ferramentas de depuracao. */
  trace: string[];
}

export function createLuckState(): LuckState {
  return { patterns: [], ledger: [] };
}

export function hasPattern(luck: LuckState, id: LuckPatternId): boolean {
  return luck.patterns.some((pattern) => pattern.id === id);
}

/** Vies base por valencia, em funcao do valor de Sorte (-100..100). */
function valenceBias(valence: Valence, luck: number): number {
  const normalized = luck / 100;
  switch (valence) {
    case 'BOON':
      return 1 + Math.max(0, normalized) * 2.5 + Math.min(0, normalized) * 0.8;
    case 'BANE':
      return 1 + Math.max(0, -normalized) * 2.5 - Math.max(0, normalized) * 0.6;
    case 'STRANGE':
      // O estranho nasce da magnitude, nao do sinal: muita Sorte ou muita
      // falta dela colocam o personagem fora do resultado comum.
      return 0.4 + Math.abs(normalized) * 2.2;
    case 'NEUTRAL':
    default:
      return 1;
  }
}

function withinWindow(possibility: Possibility<unknown>, luck: number): boolean {
  const window = possibility.luckWindow;
  if (!window) return true;
  if (window.min !== undefined && luck < window.min) return false;
  if (window.max !== undefined && luck > window.max) return false;
  return true;
}

export function resolveLuck<T>(
  rng: Rng,
  possibilities: readonly Possibility<T>[],
  luckValue: number,
  luckState: LuckState,
  situation: Situation,
): LuckResolution<T> {
  const excluded: { id: string; reason: string }[] = [];
  const trace: string[] = [];
  const ledgerAdditions: LuckLedgerEntry[] = [];

  // Etapa 1 - a janela de Sorte define o que e possivel.
  let pool = possibilities.filter((possibility) => {
    if (withinWindow(possibility, luckValue)) return true;
    excluded.push({ id: possibility.id, reason: 'fora da janela de Sorte' });
    return false;
  });

  // Etapa 2 - padroes de Sorte alteram o proprio espaco de possibilidades.
  if (hasPattern(luckState, 'EMPTY')) {
    const before = pool.length;
    pool = pool.filter((possibility) => {
      if (!possibility.commonplace) return true;
      excluded.push({ id: possibility.id, reason: 'Sorte Vazia: o acontecimento comum nao ocorre' });
      return false;
    });
    if (pool.length !== before) trace.push('Sorte Vazia removeu resultados comuns');
  }

  const dueLedger = luckState.ledger.filter((entry) => entry.dueOnDay <= situation.day);
  const ledgerConsumed: LuckLedgerEntry[] = [];

  const weighted = pool.map((possibility) => {
    let weight = possibility.weight * valenceBias(possibility.valence, luckValue);
    weight *= situation.bias?.[possibility.valence] ?? 1;

    if (hasPattern(luckState, 'ASCENDING')) {
      // Quanto pior a situacao, mais o improvavel favoravel se torna possivel.
      if (possibility.valence === 'BOON') weight *= 1 + situation.pressure * 2;
      if (possibility.valence === 'BANE') weight *= 1 - situation.pressure * 0.5;
    }

    if (hasPattern(luckState, 'CHAOTIC')) {
      weight *= possibility.valence === 'NEUTRAL' ? 0.35 : 1.9;
    }

    for (const entry of dueLedger) {
      if (hasPattern(luckState, 'MIRRORED') && entry.valence === possibility.valence) {
        weight *= 1 + entry.weight;
        if (!ledgerConsumed.includes(entry)) ledgerConsumed.push(entry);
      }
      if (hasPattern(luckState, 'FATE_DEBT') && entry.valence === 'BANE' && possibility.valence === 'BANE') {
        weight *= 1 + entry.weight;
        if (!ledgerConsumed.includes(entry)) ledgerConsumed.push(entry);
      }
    }

    return { value: possibility, weight: Math.max(0, weight) };
  });

  const chosen = weightedPick(rng, weighted);

  if (chosen) {
    trace.push(`resultado: ${chosen.id} (${chosen.valence}) com Sorte ${luckValue}`);

    // Divida de Destino: o que foi recebido agora cobra depois.
    if (hasPattern(luckState, 'FATE_DEBT') && chosen.valence === 'BOON') {
      ledgerAdditions.push({
        valence: 'BANE',
        createdOnDay: situation.day,
        dueOnDay: situation.day + 3 + rng.int(0, 4),
        weight: 0.9,
        reason: `divida contraida por ${chosen.id}`,
      });
    }

    // Sorte Espelhada: o acontecimento tende a se repetir em forma parecida.
    if (hasPattern(luckState, 'MIRRORED') && chosen.valence !== 'NEUTRAL') {
      ledgerAdditions.push({
        valence: chosen.valence,
        createdOnDay: situation.day,
        dueOnDay: situation.day + 2 + rng.int(0, 3),
        weight: 0.7,
        reason: `eco de ${chosen.id}`,
      });
    }
  } else {
    trace.push('nenhum resultado era possivel para esta Sorte');
  }

  return { chosen, excluded, ledgerAdditions, ledgerConsumed, trace };
}

/** Aplica ao estado as consequencias de livro-razao de uma resolucao. */
export function commitLuckResolution<T>(luckState: LuckState, resolution: LuckResolution<T>): void {
  luckState.ledger = luckState.ledger.filter((entry) => !resolution.ledgerConsumed.includes(entry));
  luckState.ledger.push(...resolution.ledgerAdditions);
}
