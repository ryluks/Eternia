/**
 * Motor de reacoes (sec. 9).
 *
 *   CONDICOES + ELEMENTOS PRESENTES + ATRIBUTOS + CONTEXTO = REACAO
 *
 * Nenhuma combinacao e programada a mao: o motor procura, entre todas as
 * reacoes registradas, aquelas cujas condicoes o estado atual satisfaz. Uma
 * reacao pode mudar o personagem o bastante para habilitar outra - por isso a
 * avaliacao acontece em cascata, com limite para nao virar loop.
 */

import type { ReactionDef, TriggerKind } from '../model/types.ts';
import { evaluateConditions } from './conditions.ts';
import { applyEffects } from './effects.ts';
import { log, refreshContext, type EvalContext } from './context.ts';

export interface FiredReaction {
  id: string;
  name: string;
  clue: string;
  /** Primeira vez que este jogador ve esta reacao acontecer. */
  firstTime: boolean;
}

export interface ReactionRunResult {
  fired: FiredReaction[];
}

function isAvailable(reaction: ReactionDef, context: EvalContext): boolean {
  const previous = context.character.reactionLog.filter((entry) => entry.id === reaction.id);
  if (previous.length === 0) return true;
  if (reaction.once) return false;
  if (reaction.cooldownDays !== undefined) {
    const last = Math.max(...previous.map((entry) => entry.day));
    return context.world.day - last >= reaction.cooldownDays;
  }
  return true;
}

export function findMatchingReactions(context: EvalContext, trigger: TriggerKind): ReactionDef[] {
  return [...context.registry.reactions.values()]
    .filter((reaction) => reaction.on.includes(trigger))
    .filter((reaction) => isAvailable(reaction, context))
    .filter((reaction) => evaluateConditions(reaction.conditions, context))
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
}

export function runReactions(context: EvalContext, maxCascade = 2): ReactionRunResult {
  const fired: FiredReaction[] = [];
  let depth = 0;
  let trigger = context.trigger.kind;

  while (depth <= maxCascade) {
    const candidates = findMatchingReactions(context, trigger);
    if (candidates.length === 0) break;

    let firedThisPass = 0;
    for (const reaction of candidates) {
      // As condicoes sao reavaliadas: a reacao anterior pode ter invalidado esta.
      if (!isAvailable(reaction, context) || !evaluateConditions(reaction.conditions, context)) continue;

      const firstTime = !context.character.discoveredReactions.includes(reaction.id);
      context.character.reactionLog.push({ id: reaction.id, day: context.world.day });
      if (firstTime) context.character.discoveredReactions.push(reaction.id);

      // A pista vem antes dos numeros: o jogador ve o fenomeno, nao a formula.
      const clue = Array.isArray(reaction.clue) ? context.rng.pick(reaction.clue) : reaction.clue;
      log(context, clue);
      if (!context.character.seenClues.includes(clue)) context.character.seenClues.push(clue);

      applyEffects(reaction.effects, context, reaction.id);

      if (reaction.revealsKnowledge && !context.character.knowledge.some((k) => k.id === reaction.revealsKnowledge)) {
        context.character.knowledge.push({
          id: reaction.revealsKnowledge,
          learnedOnDay: context.world.day,
          certainty: 'OBSERVED',
          origin: 'SELF',
        });
      }

      fired.push({ id: reaction.id, name: reaction.name, clue, firstTime });
      firedThisPass += 1;
      refreshContext(context);
    }

    if (firedThisPass === 0) break;
    // Cascata: o que mudou no personagem pode disparar outra coisa.
    trigger = 'ATTRIBUTE_CHANGED';
    depth += 1;
  }

  return { fired };
}
