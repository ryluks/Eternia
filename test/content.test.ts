import test from 'node:test';
import assert from 'node:assert/strict';

import { createRegistry, validateRegistry } from '../src/engine/registry.ts';
import { CIDADE_CINZENTA_PACK, createMvpRegistry } from '../src/content/index.ts';
import { EVENTS, ITEMS, MARKS, MUTATIONS, PACTS, REACTIONS } from '../src/content/index.ts';

test('o conteudo do MVP nao tem referencia quebrada', () => {
  const problems = validateRegistry(createRegistry(CIDADE_CINZENTA_PACK));
  assert.deepEqual(problems, []);
});

test('o MVP entrega o escopo declarado no briefing', () => {
  assert.equal(ITEMS.length, 20, '20 reliquias');
  assert.ok(MARKS.length >= 10, '10 marcas');
  assert.ok(MUTATIONS.length >= 10, '10 mutacoes');
  assert.ok(PACTS.length >= 5, '5 pactos');
  assert.ok(REACTIONS.length >= 20, '20 reacoes');
  assert.ok(EVENTS.length >= 15, '15 eventos');
});

test('todo item tem pelo menos dois caminhos de evolucao', () => {
  for (const item of ITEMS) {
    const destinos = new Set<string>();
    for (const state of item.states) {
      for (const transition of state.transitions ?? []) destinos.add(transition.to);
    }
    assert.ok(destinos.size >= 2, `${item.id} tem apenas ${destinos.size} destino(s)`);
  }
});

test('nenhum estado de item e inalcancavel', () => {
  for (const item of ITEMS) {
    const alcancaveis = new Set([item.initialState]);
    for (const state of item.states) {
      for (const transition of state.transitions ?? []) alcancaveis.add(transition.to);
    }
    for (const state of item.states) {
      assert.ok(alcancaveis.has(state.id), `${item.id}/${state.id} nao e alcancavel`);
    }
  }
});

test('todo pacto declara beneficio, custo e condicao', () => {
  for (const pact of PACTS) {
    assert.ok(pact.benefit.length > 0, `${pact.id} sem beneficio`);
    assert.ok(pact.cost.length > 0, `${pact.id} sem custo`);
    assert.ok(pact.condition.length > 0, `${pact.id} sem condicao de manutencao`);
  }
});

test('toda reacao tem pista narrativa sem numeros', () => {
  for (const reaction of REACTIONS) {
    const clues = Array.isArray(reaction.clue) ? reaction.clue : [reaction.clue];
    assert.ok(clues.length > 0, `${reaction.id} sem pista`);
    for (const clue of clues) {
      assert.ok(clue.length > 10, `${reaction.id} com pista curta demais`);
      assert.ok(!/\d/.test(clue), `${reaction.id} entrega numero na pista: ${clue}`);
    }
  }
});

test('reacao que se repete tem mais de uma pista', () => {
  for (const reaction of REACTIONS) {
    if (reaction.once || reaction.cooldownDays === undefined || reaction.cooldownDays > 4) continue;
    assert.ok(Array.isArray(reaction.clue), `${reaction.id} repete sempre a mesma frase`);
  }
});

test('existem conhecimentos rivais sobre o mesmo assunto', () => {
  const registry = createMvpRegistry();
  const bySubject = new Map<string, number>();
  for (const entry of registry.knowledge.values()) {
    bySubject.set(entry.subject, (bySubject.get(entry.subject) ?? 0) + 1);
  }
  assert.ok([...bySubject.values()].some((count) => count > 1));
});

test('a validacao reclama de referencia inexistente', () => {
  const problems = validateRegistry(
    createRegistry({
      ...CIDADE_CINZENTA_PACK,
      reactions: [
        {
          id: 'quebrada',
          name: 'Quebrada',
          on: ['TICK'],
          conditions: [],
          clue: 'uma pista qualquer',
          effects: [{ kind: 'addMutation', id: 'mutacao_que_nao_existe' }],
        },
      ],
    }),
  );
  assert.ok(problems.some((problem) => problem.includes('mutacao_que_nao_existe')));
});
