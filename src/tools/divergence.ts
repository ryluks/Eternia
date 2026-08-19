/**
 * Metrica principal de design (sec. 33): DIVERGENCIA.
 *
 * A hipotese que o MVP precisa provar e uma so:
 *
 *   dois jogadores que comecam iguais conseguem, em pouco tempo, virar
 *   personagens diferentes de um jeito interessante?
 *
 * Este harness roda N jogadores identicos com seeds diferentes e mede o quanto
 * eles divergiram. Retencao vem depois; se a divergencia nao aparecer aqui, o
 * resto do jogo nao resolve.
 *
 *   node src/tools/divergence.ts [jogadores] [dias...]
 */

import { createRng } from '../core/rng.ts';
import { createCharacter, identitySignature } from '../model/character.ts';
import { createMvpRegistry } from '../content/index.ts';
import { createWorld, runDays, type WorldItemPool } from '../engine/simulation.ts';
import type { CharacterState } from '../model/types.ts';
import type { ContentRegistry } from '../engine/registry.ts';

export interface DivergenceReport {
  players: number;
  days: number;
  distinctSignatures: number;
  /** Distancia media de Jaccard entre todos os pares de personagens. */
  meanPairDistance: number;
  identicalPairs: number;
  withMarks: number;
  withMutations: number;
  withPacts: number;
  withLuckPatterns: number;
  itemTransformations: number;
  distinctItemStates: number;
  distinctReactionsDiscovered: number;
  meanKnowledge: number;
  rivalKnowledge: number;
}

function tokens(character: CharacterState): Set<string> {
  return new Set(identitySignature(character).split('|').filter(Boolean));
}

function jaccardDistance(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) if (b.has(token)) intersection += 1;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : 1 - intersection / union;
}

/** Conhecimentos rivais: versoes diferentes do mesmo assunto na populacao. */
function countRivalKnowledge(characters: readonly CharacterState[], registry: ContentRegistry): number {
  const bySubject = new Map<string, Set<string>>();
  for (const character of characters) {
    for (const record of character.knowledge) {
      const subject = registry.knowledge.get(record.id)?.subject;
      if (!subject) continue;
      const set = bySubject.get(subject) ?? new Set<string>();
      set.add(record.id);
      bySubject.set(subject, set);
    }
  }
  return [...bySubject.values()].filter((set) => set.size > 1).length;
}

export function simulatePopulation(playerCount: number, days: number, seedPrefix = 'div'): CharacterState[] {
  const registry = createMvpRegistry();
  const characters: CharacterState[] = [];

  for (let i = 0; i < playerCount; i += 1) {
    const character = createCharacter(`player_${i}`, `Jogador ${i}`);
    const world = createWorld('cidade_cinzenta');
    const pool: WorldItemPool = { abandoned: [] };
    runDays({ character, world, registry, rng: createRng(`${seedPrefix}-${i}`), days, pool });
    characters.push(character);
  }

  return characters;
}

export function measureDivergence(characters: readonly CharacterState[], days: number): DivergenceReport {
  const registry = createMvpRegistry();
  const signatures = characters.map((character) => identitySignature(character));
  const tokenSets = characters.map(tokens);

  let distanceSum = 0;
  let pairs = 0;
  let identicalPairs = 0;
  for (let i = 0; i < characters.length; i += 1) {
    for (let j = i + 1; j < characters.length; j += 1) {
      distanceSum += jaccardDistance(tokenSets[i]!, tokenSets[j]!);
      if (signatures[i] === signatures[j]) identicalPairs += 1;
      pairs += 1;
    }
  }

  const itemStates = new Set<string>();
  let transformations = 0;
  for (const character of characters) {
    transformations += character.counters.transformations ?? 0;
    for (const item of character.inventory) itemStates.add(`${item.typeId}/${item.state}`);
  }

  const reactions = new Set<string>();
  for (const character of characters) for (const id of character.discoveredReactions) reactions.add(id);

  return {
    players: characters.length,
    days,
    distinctSignatures: new Set(signatures).size,
    meanPairDistance: pairs === 0 ? 0 : distanceSum / pairs,
    identicalPairs,
    withMarks: characters.filter((character) => character.marks.length > 0).length,
    withMutations: characters.filter((character) => character.mutations.length > 0).length,
    withPacts: characters.filter((character) => character.pacts.some((pact) => pact.status !== 'BROKEN')).length,
    withLuckPatterns: characters.filter((character) => character.luck.patterns.length > 0).length,
    itemTransformations: transformations,
    distinctItemStates: itemStates.size,
    distinctReactionsDiscovered: reactions.size,
    meanKnowledge:
      characters.reduce((sum, character) => sum + character.knowledge.length, 0) / Math.max(1, characters.length),
    rivalKnowledge: countRivalKnowledge(characters, registry),
  };
}

export function runDivergence(playerCount: number, days: number): DivergenceReport {
  return measureDivergence(simulatePopulation(playerCount, days), days);
}

function formatReport(report: DivergenceReport): string {
  const percent = (value: number): string => `${Math.round((value / report.players) * 100)}%`;
  return [
    `--- ${report.days} DIAS, ${report.players} JOGADORES ---`,
    `personagens distintos:        ${report.distinctSignatures}/${report.players}`,
    `pares identicos:              ${report.identicalPairs}`,
    `distancia media entre pares:  ${report.meanPairDistance.toFixed(2)}`,
    `com marcas:                   ${percent(report.withMarks)}`,
    `com mutacoes:                 ${percent(report.withMutations)}`,
    `com pactos:                   ${percent(report.withPacts)}`,
    `com padrao de Sorte:          ${percent(report.withLuckPatterns)}`,
    `itens transformados:          ${report.itemTransformations}`,
    `estados de item distintos:    ${report.distinctItemStates}`,
    `reacoes descobertas:          ${report.distinctReactionsDiscovered}`,
    `conhecimentos por jogador:    ${report.meanKnowledge.toFixed(1)}`,
    `assuntos com versoes rivais:  ${report.rivalKnowledge}`,
  ].join('\n');
}

const isMain = process.argv[1]?.endsWith('divergence.ts') ?? false;
if (isMain) {
  const playerCount = Number(process.argv[2] ?? 24);
  const dayList = process.argv.length > 3 ? process.argv.slice(3).map(Number) : [7, 30, 90];
  for (const days of dayList) {
    console.log(formatReport(runDivergence(playerCount, days)));
    console.log('');
  }
}
