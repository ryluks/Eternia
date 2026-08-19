/**
 * Pactos (sec. 6).
 *
 * Todo pacto tem beneficio, custo, condicao e possivel evolucao. O beneficio
 * entra pelos modificadores dinamicos; o custo e a condicao sao cobrados aqui,
 * uma vez por dia. Um pacto que deixa de ser honrado nao some: ele se quebra, e
 * a quebra fica na linha de existencia.
 */

import { evaluateConditions } from './conditions.ts';
import { applyEffects } from './effects.ts';
import { pushTimeline } from '../model/character.ts';
import { log, refreshContext, type EvalContext } from './context.ts';

export interface PactTickResult {
  broken: string[];
  evolved: { from: string; to: string }[];
}

export function tickPacts(context: EvalContext): PactTickResult {
  const result: PactTickResult = { broken: [], evolved: [] };

  for (const record of [...context.character.pacts]) {
    if (record.status !== 'ACTIVE') continue;
    const def = context.registry.pacts.get(record.id);
    if (!def) continue;

    if (!evaluateConditions(def.condition, context)) {
      record.status = 'BROKEN';
      result.broken.push(record.id);
      pushTimeline(context.character, {
        day: context.world.day,
        text: `O pacto com ${def.entity} se rompeu.`,
        kind: 'PACT',
      });
      log(context, `${def.entity} nao encontrou mais o que buscava.`);
      refreshContext(context);
      continue;
    }

    applyEffects(def.cost, context, def.id);

    if (def.evolvesTo && evaluateConditions(def.evolutionConditions, context)) {
      record.status = 'EVOLVED';
      context.character.pacts.push({ id: def.evolvesTo, status: 'ACTIVE', madeOnDay: context.world.day });
      const next = context.registry.pacts.get(def.evolvesTo);
      pushTimeline(context.character, {
        day: context.world.day,
        text: next ? `O pacto virou outra coisa: ${next.name}.` : 'O pacto virou outra coisa.',
        kind: 'PACT',
      });
      log(context, next ? `${def.entity} pediu mais. Agora e ${next.name}.` : 'O pacto mudou.');
      result.evolved.push({ from: def.id, to: def.evolvesTo });
      refreshContext(context);
    }
  }

  return result;
}
