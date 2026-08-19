/**
 * Encontros presenciais (sec. 17/18).
 *
 * O Bluetooth prova proximidade fisica; ele nao decide nada. Toda a validacao
 * acontece aqui, do lado do servidor:
 *
 *   - a sessao de proximidade existe, e dos dois jogadores, nao expirou e nao
 *     foi usada;
 *   - os dois consentiram;
 *   - os itens oferecidos pertencem mesmo a quem os oferece;
 *   - consequencias permanentes exigem aceite explicito;
 *   - a transacao e atomica: ou os dois lados mudam, ou nenhum muda.
 *
 * A atomicidade e obtida trabalhando sobre copias e so publicando o resultado
 * quando tudo deu certo. Nunca pode existir "A perdeu e B nao recebeu", nem
 * duas copias do mesmo item.
 */

import type {
  CharacterState,
  EncounterRequest,
  ItemInstance,
  ProximitySession,
  ResonanceDef,
  WorldState,
} from '../model/types.ts';
import type { Rng } from '../core/rng.ts';
import type { ContentRegistry } from './registry.ts';
import { createContext, type JournalEntry } from './context.ts';
import { evaluateConditions } from './conditions.ts';
import { applyEffects } from './effects.ts';
import { evolveItem } from './evolution.ts';
import { runReactions } from './reactions.ts';
import { itemDisplayName, transferItem } from '../model/item.ts';
import { pushTimeline } from '../model/character.ts';
import { resolveLuck, commitLuckResolution, type Possibility } from '../core/luck.ts';

export interface ServerState {
  characters: Map<string, CharacterState>;
  sessions: Map<string, ProximitySession>;
  world: WorldState;
  registry: ContentRegistry;
}

export type EncounterFailure =
  | 'UNKNOWN_SESSION'
  | 'SESSION_EXPIRED'
  | 'SESSION_CONSUMED'
  | 'PLAYER_MISMATCH'
  | 'MISSING_CONSENT'
  | 'CONSENT_REQUIRED'
  | 'ITEM_NOT_OWNED'
  | 'ITEM_REQUIRED'
  | 'UNKNOWN_PLAYER'
  | 'NOTHING_HAPPENED';

export interface EncounterResult {
  ok: boolean;
  reason?: EncounterFailure;
  /** Consequencias permanentes possiveis, informadas antes de acontecerem. */
  disclosure?: string[];
  journal: JournalEntry[];
  transferred: { instanceId: string; from: string; to: string }[];
}

export function openProximitySession(
  server: ServerState,
  rng: Rng,
  playerA: string,
  playerB: string,
  validForDays = 1,
): ProximitySession {
  const session: ProximitySession = {
    id: `enc_${rng.int(100000, 999999)}_${server.world.day}`,
    playerA,
    playerB,
    createdOnDay: server.world.day,
    expiresOnDay: server.world.day + validForDays,
    consumed: false,
  };
  server.sessions.set(session.id, session);
  return session;
}

function validateSession(server: ServerState, request: EncounterRequest): EncounterFailure | null {
  const session = server.sessions.get(request.sessionId);
  if (!session) return 'UNKNOWN_SESSION';
  if (session.consumed) return 'SESSION_CONSUMED';
  if (session.expiresOnDay < server.world.day) return 'SESSION_EXPIRED';

  const pair = new Set([session.playerA, session.playerB]);
  if (!pair.has(request.a.playerId) || !pair.has(request.b.playerId)) return 'PLAYER_MISMATCH';
  if (request.a.playerId === request.b.playerId) return 'PLAYER_MISMATCH';
  if (!request.a.consent || !request.b.consent) return 'MISSING_CONSENT';
  return null;
}

function findOffered(character: CharacterState, instanceId: string | undefined): ItemInstance | undefined {
  if (!instanceId) return undefined;
  return character.inventory.find((item) => item.instanceId === instanceId);
}

function matchingResonances(
  server: ServerState,
  self: CharacterState,
  partner: CharacterState,
  rng: Rng,
): ResonanceDef[] {
  const context = createContext({
    character: self,
    world: server.world,
    registry: server.registry,
    rng,
    trigger: { kind: 'ENCOUNTER', partnerId: partner.id },
    partner,
  });
  return [...server.registry.resonances.values()].filter(
    (resonance) => evaluateConditions(resonance.self, context) && evaluateConditions(resonance.partner, context),
  );
}

/**
 * Executa um encontro. Trabalha em copias e so publica no fim - por isso a
 * funcao pode falhar em qualquer ponto sem deixar estado pela metade.
 */
export function executeEncounter(server: ServerState, request: EncounterRequest, rng: Rng): EncounterResult {
  const journal: JournalEntry[] = [];
  const transferred: { instanceId: string; from: string; to: string }[] = [];

  const sessionProblem = validateSession(server, request);
  if (sessionProblem) return { ok: false, reason: sessionProblem, journal, transferred };

  const originalA = server.characters.get(request.a.playerId);
  const originalB = server.characters.get(request.b.playerId);
  if (!originalA || !originalB) return { ok: false, reason: 'UNKNOWN_PLAYER', journal, transferred };

  // Copias de trabalho: nada do que acontecer abaixo toca o estado publicado
  // ate a confirmacao final.
  const a: CharacterState = structuredClone(originalA);
  const b: CharacterState = structuredClone(originalB);

  const offeredA = findOffered(a, request.a.offeredItemId);
  const offeredB = findOffered(b, request.b.offeredItemId);

  const needsItems = request.kind === 'DIRECT_TRADE' || request.kind === 'UNKNOWN_TRADE';
  if (needsItems) {
    if (!request.a.offeredItemId || !request.b.offeredItemId) {
      return { ok: false, reason: 'ITEM_REQUIRED', journal, transferred };
    }
    if (!offeredA || !offeredB) return { ok: false, reason: 'ITEM_NOT_OWNED', journal, transferred };
  }

  const contextFor = (self: CharacterState, partner: CharacterState, item?: ItemInstance) =>
    createContext({
      character: self,
      world: server.world,
      registry: server.registry,
      rng,
      trigger: { kind: 'ENCOUNTER', partnerId: partner.id },
      item,
      partner,
      journal,
    });

  const swapItems = (): void => {
    if (!offeredA || !offeredB) return;
    a.inventory = a.inventory.filter((item) => item.instanceId !== offeredA.instanceId);
    b.inventory = b.inventory.filter((item) => item.instanceId !== offeredB.instanceId);
    transferItem(offeredA, b.id, server.world.day);
    transferItem(offeredB, a.id, server.world.day);
    b.inventory.push(offeredA);
    a.inventory.push(offeredB);
    transferred.push({ instanceId: offeredA.instanceId, from: a.id, to: b.id });
    transferred.push({ instanceId: offeredB.instanceId, from: b.id, to: a.id });
    pushTimeline(a, {
      day: server.world.day,
      text: `Trocou ${itemDisplayName(offeredA, server.registry)} por ${itemDisplayName(offeredB, server.registry)}.`,
      kind: 'ENCOUNTER',
    });
    pushTimeline(b, {
      day: server.world.day,
      text: `Trocou ${itemDisplayName(offeredB, server.registry)} por ${itemDisplayName(offeredA, server.registry)}.`,
      kind: 'ENCOUNTER',
    });
  };

  switch (request.kind) {
    case 'DIRECT_TRADE': {
      swapItems();
      break;
    }

    case 'UNKNOWN_TRADE': {
      // Os dois colocam um item sem saber o resultado. O espaco de
      // possibilidades usa a Sorte somada dos dois: um encontro tem a sorte de
      // duas pessoas, nao de uma.
      const luckA = createContext({
        character: a,
        world: server.world,
        registry: server.registry,
        rng,
        trigger: { kind: 'ENCOUNTER' },
      }).attributes.LUCK.value;
      const luckB = createContext({
        character: b,
        world: server.world,
        registry: server.registry,
        rng,
        trigger: { kind: 'ENCOUNTER' },
      }).attributes.LUCK.value;
      const sharedLuck = Math.round((luckA + luckB) / 2);

      const possibilities: Possibility<'SWAP' | 'SWAP_CHANGED' | 'REFUSED' | 'MARKED'>[] = [
        { id: 'swap', value: 'SWAP', weight: 4, valence: 'NEUTRAL', commonplace: true },
        { id: 'swap_changed', value: 'SWAP_CHANGED', weight: 2, valence: 'STRANGE' },
        { id: 'refused', value: 'REFUSED', weight: 1, valence: 'BANE', luckWindow: { max: 20 } },
        { id: 'marked', value: 'MARKED', weight: 1.5, valence: 'BOON', luckWindow: { min: -10 } },
      ];

      const resolution = resolveLuck(rng, possibilities, sharedLuck, a.luck, {
        pressure: 0.5,
        day: server.world.day,
      });
      commitLuckResolution(a.luck, resolution);

      const outcome = resolution.chosen?.value ?? 'REFUSED';
      if (outcome === 'REFUSED') {
        journal.push({ day: server.world.day, text: 'Os dois itens recusaram a troca.' });
        break;
      }

      swapItems();

      if (outcome === 'SWAP_CHANGED' && offeredA && offeredB) {
        // A transformacao vem do proprio conteudo do item (transicoes com
        // gatilho ENCOUNTER); o motor nao inventa estados.
        evolveItem(offeredA, 'ENCOUNTER', contextFor(b, a, offeredA));
        evolveItem(offeredB, 'ENCOUNTER', contextFor(a, b, offeredB));
      }

      if (outcome === 'MARKED' && offeredA && offeredB) {
        for (const [item, holder] of [
          [offeredA, b],
          [offeredB, a],
        ] as const) {
          item.acquiredTags.push('TROCADO');
          item.memory.push({
            day: server.world.day,
            text: `Mudou de maos em um Encontro com ${holder.name}.`,
            hidden: true,
          });
        }
      }
      break;
    }

    case 'RESONANCE': {
      const pairs: [CharacterState, CharacterState][] = [
        [a, b],
        [b, a],
      ];
      const disclosure: string[] = [];
      let anything = false;

      for (const [self, partner] of pairs) {
        for (const resonance of matchingResonances(server, self, partner, rng)) {
          const side = self.id === request.a.playerId ? request.a : request.b;
          const otherSide = self.id === request.a.playerId ? request.b : request.a;
          if (resonance.permanent && !(side.acceptsPermanent && otherSide.acceptsPermanent)) {
            disclosure.push(`${resonance.name}: consequencia permanente para os dois`);
            continue;
          }
          anything = true;
          const context = contextFor(self, partner);
          journal.push({ day: server.world.day, text: resonance.clue });
          applyEffects(resonance.effectsSelf, context, resonance.id);
          const partnerContext = contextFor(partner, self);
          applyEffects(resonance.effectsPartner, partnerContext, resonance.id);
          pushTimeline(self, { day: server.world.day, text: resonance.clue, kind: 'ENCOUNTER' });
        }
      }

      if (!anything && disclosure.length > 0) {
        return { ok: false, reason: 'CONSENT_REQUIRED', disclosure, journal, transferred };
      }
      if (!anything) return { ok: false, reason: 'NOTHING_HAPPENED', journal, transferred };
      break;
    }

    case 'CONTAMINATION': {
      // Contaminacao passa mutacoes marcadas como contagiosas. E permanente,
      // logo exige aceite dos dois lados - sem excecao.
      if (!request.a.acceptsPermanent || !request.b.acceptsPermanent) {
        const possible: string[] = [];
        for (const [self, partner] of [
          [a, b],
          [b, a],
        ] as const) {
          for (const record of self.mutations) {
            const def = server.registry.mutations.get(record.id);
            if (def?.tags.includes('CONTAGIOSO') && !partner.mutations.some((m) => m.id === record.id)) {
              possible.push(`${partner.name} pode receber ${def.name} (permanente)`);
            }
          }
        }
        return { ok: false, reason: 'CONSENT_REQUIRED', disclosure: possible, journal, transferred };
      }

      let spread = false;
      for (const [self, partner] of [
        [a, b],
        [b, a],
      ] as const) {
        for (const record of self.mutations) {
          const def = server.registry.mutations.get(record.id);
          if (!def?.tags.includes('CONTAGIOSO')) continue;
          if (partner.mutations.some((mutation) => mutation.id === record.id)) continue;
          const context = contextFor(partner, self);
          applyEffects([{ kind: 'addMutation', id: record.id }], context, 'contamination');
          spread = true;
        }
      }
      if (!spread) return { ok: false, reason: 'NOTHING_HAPPENED', journal, transferred };
      break;
    }

    case 'SHARED_PACT': {
      const pactId = request.a.pactId ?? request.b.pactId;
      if (!pactId || !server.registry.pacts.has(pactId)) {
        return { ok: false, reason: 'NOTHING_HAPPENED', journal, transferred };
      }
      if (!request.a.acceptsPermanent || !request.b.acceptsPermanent) {
        const def = server.registry.pacts.get(pactId);
        return {
          ok: false,
          reason: 'CONSENT_REQUIRED',
          disclosure: [`Pacto compartilhado com ${def?.entity ?? pactId}: vale para os dois, e permanece`],
          journal,
          transferred,
        };
      }
      for (const [self, partner] of [
        [a, b],
        [b, a],
      ] as const) {
        if (self.pacts.some((pact) => pact.id === pactId)) continue;
        self.pacts.push({ id: pactId, status: 'ACTIVE', madeOnDay: server.world.day, partnerId: partner.id });
        pushTimeline(self, {
          day: server.world.day,
          text: `Fez um pacto compartilhado com ${partner.name}.`,
          kind: 'PACT',
        });
      }
      break;
    }

    default:
      return { ok: false, reason: 'NOTHING_HAPPENED', journal, transferred };
  }

  // Reacoes de encontro para os dois lados, ainda sobre as copias.
  for (const [self, partner] of [
    [a, b],
    [b, a],
  ] as const) {
    runReactions(contextFor(self, partner));
  }

  a.counters.encounters = (a.counters.encounters ?? 0) + 1;
  b.counters.encounters = (b.counters.encounters ?? 0) + 1;

  // Publicacao atomica.
  server.characters.set(a.id, a);
  server.characters.set(b.id, b);
  const session = server.sessions.get(request.sessionId);
  if (session) session.consumed = true;

  return { ok: true, journal, transferred };
}

/**
 * Invariante de integridade: nenhuma instancia de item pode existir em dois
 * inventarios. Usado em testes e como verificacao de sanidade do servidor.
 */
export function findDuplicatedItems(server: ServerState): string[] {
  const seen = new Map<string, string>();
  const duplicated: string[] = [];
  for (const character of server.characters.values()) {
    for (const item of character.inventory) {
      const previous = seen.get(item.instanceId);
      if (previous) duplicated.push(`${item.instanceId} em ${previous} e ${character.id}`);
      else seen.set(item.instanceId, character.id);
    }
  }
  return duplicated;
}
