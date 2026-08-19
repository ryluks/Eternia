import test from 'node:test';
import assert from 'node:assert/strict';

import { createRng } from '../src/core/rng.ts';
import { createCharacter, identitySignature } from '../src/model/character.ts';
import { createWorld, runDays, advanceDay, type PlayerPolicy } from '../src/engine/simulation.ts';
import { resolveDeath } from '../src/engine/death.ts';
import { makeContext, registry } from './helpers.ts';

const policy: PlayerPolicy = {
  useItems: (character, rng) => (character.inventory.length > 0 ? [rng.pick(character.inventory).instanceId] : []),
  acceptsPact: () => true,
  abandonsItem: () => null,
};

function simulate(seed: string, days: number) {
  const character = createCharacter(`player_${seed}`, seed);
  const world = createWorld('cidade_cinzenta');
  const reports = runDays({ character, world, registry, rng: createRng(seed), days, policy });
  return { character, reports };
}

test('a mesma seed produz exatamente a mesma historia', () => {
  const a = simulate('replay', 20);
  const b = simulate('replay', 20);
  assert.equal(identitySignature(a.character), identitySignature(b.character));
  assert.deepEqual(
    a.character.timeline.map((entry) => entry.text),
    b.character.timeline.map((entry) => entry.text),
  );
});

test('seeds diferentes produzem personagens diferentes', () => {
  const a = simulate('vida-a', 20);
  const b = simulate('vida-b', 20);
  assert.notEqual(identitySignature(a.character), identitySignature(b.character));
});

test('o dia avanca clima, hora e a linha de existencia', () => {
  const character = createCharacter('p', 'P');
  const world = createWorld('cidade_cinzenta');
  const report = advanceDay({ character, world, registry, rng: createRng('dia'), policy });
  assert.equal(report.day, 2);
  assert.equal(character.day, 2);
  assert.ok(report.journal.length > 0);
});

test('morrer nao apaga o personagem: deixa consequencia e retorno', () => {
  const character = createCharacter('morto', 'Morto');
  character.attributes.BODY.base = 10;
  character.alive = false;
  const context = makeContext(character, { kind: 'DEATH' });

  const result = resolveDeath(context, 'teste');

  assert.equal(result.returned, true);
  assert.equal(character.alive, true);
  assert.equal(character.counters.deaths, 1);
  assert.equal(character.counters.returns, 1);
  assert.ok(character.timeline.some((entry) => entry.kind === 'DEATH'));
});

test('itens que sobreviveram a uma morte guardam isso', () => {
  const character = createCharacter('sobrevivente', 'Sobrevivente');
  const rng = createRng('morte-item');
  const tipo = registry.items.get('coracao_de_pedra')!;
  character.inventory.push({
    instanceId: 'item_teste',
    typeId: tipo.id,
    state: tipo.initialState,
    ownerId: character.id,
    location: null,
    acquiredTags: [],
    properties: {},
    history: [],
    memory: [],
    counters: { uses: 0, daysInState: 0, daysUnused: 0, daysAbandoned: 0, transfers: 0, deathsSurvived: 0 },
    previousOwners: [],
    createdAtDay: 1,
    modifiedAtDay: 1,
  });

  const context = makeContext(character, { kind: 'DEATH' });
  context.rng = rng;
  resolveDeath(context, 'teste');

  const restante = character.inventory[0];
  if (restante) {
    assert.equal(restante.counters.deathsSurvived, 1);
    assert.ok(restante.history.some((entry) => entry.text.includes('morte')));
  }
});

test('em 30 dias o personagem acumula historia, e nao so numeros', () => {
  const { character } = simulate('historia', 30);
  assert.ok(character.timeline.length >= 10, 'a linha de existencia precisa contar alguma coisa');
  assert.ok(character.marks.length + character.mutations.length + character.knowledge.length > 0);
});
