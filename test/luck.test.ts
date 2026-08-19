import test from 'node:test';
import assert from 'node:assert/strict';

import { createRng } from '../src/core/rng.ts';
import { createLuckState, resolveLuck, commitLuckResolution, type Possibility } from '../src/core/luck.ts';

const possibilities: Possibility<string>[] = [
  { id: 'comum', value: 'comum', weight: 5, valence: 'NEUTRAL', commonplace: true },
  { id: 'chave', value: 'chave', weight: 2, valence: 'BOON', luckWindow: { min: 20 } },
  { id: 'porta_impossivel', value: 'porta', weight: 2, valence: 'STRANGE', luckWindow: { max: -30 } },
];

test('Sorte decide o que e possivel, e nao apenas o que e provavel', () => {
  const neutro = resolveLuck(createRng('a'), possibilities, 0, createLuckState(), { pressure: 0, day: 1 });
  const excluidos = neutro.excluded.map((entry) => entry.id).sort();
  assert.deepEqual(excluidos, ['chave', 'porta_impossivel']);

  const sortudo = resolveLuck(createRng('a'), possibilities, 50, createLuckState(), { pressure: 0, day: 1 });
  assert.deepEqual(sortudo.excluded.map((entry) => entry.id), ['porta_impossivel']);

  const azarado = resolveLuck(createRng('a'), possibilities, -50, createLuckState(), { pressure: 0, day: 1 });
  assert.deepEqual(azarado.excluded.map((entry) => entry.id), ['chave']);
});

test('Sorte negativa abre resultados que jogador nenhum ve com Sorte alta', () => {
  const state = createLuckState();
  const resultados = new Set<string>();
  for (let i = 0; i < 60; i += 1) {
    const resolution = resolveLuck(createRng(`neg-${i}`), possibilities, -60, state, { pressure: 0, day: 1 });
    if (resolution.chosen) resultados.add(resolution.chosen.id);
  }
  assert.ok(resultados.has('porta_impossivel'));
});

test('Sorte Vazia faz o acontecimento comum simplesmente nao ocorrer', () => {
  const state = createLuckState();
  state.patterns.push({ id: 'EMPTY', acquiredOnDay: 1, sourceId: 'teste' });

  const resolution = resolveLuck(createRng('vazia'), possibilities, 0, state, { pressure: 0, day: 1 });
  assert.equal(resolution.chosen, null);
  assert.ok(resolution.excluded.some((entry) => entry.reason.includes('Sorte Vazia')));
});

test('Divida de Destino cobra depois do que deu certo agora', () => {
  const state = createLuckState();
  state.patterns.push({ id: 'FATE_DEBT', acquiredOnDay: 1, sourceId: 'teste' });

  const boons: Possibility<string>[] = [{ id: 'boa', value: 'boa', weight: 1, valence: 'BOON' }];
  const resolution = resolveLuck(createRng('divida'), boons, 40, state, { pressure: 0, day: 10 });
  commitLuckResolution(state, resolution);

  assert.equal(state.ledger.length, 1);
  assert.equal(state.ledger[0]?.valence, 'BANE');
  assert.ok((state.ledger[0]?.dueOnDay ?? 0) > 10);
});

test('Sorte Ascendente favorece o improvavel favoravel quando a situacao esta pior', () => {
  const state = createLuckState();
  state.patterns.push({ id: 'ASCENDING', acquiredOnDay: 1, sourceId: 'teste' });

  const mix: Possibility<string>[] = [
    { id: 'boa', value: 'boa', weight: 1, valence: 'BOON' },
    { id: 'ruim', value: 'ruim', weight: 1, valence: 'BANE' },
  ];

  const count = (pressure: number): number => {
    let boas = 0;
    for (let i = 0; i < 300; i += 1) {
      const resolution = resolveLuck(createRng(`asc-${pressure}-${i}`), mix, 0, state, { pressure, day: 1 });
      if (resolution.chosen?.id === 'boa') boas += 1;
    }
    return boas;
  };

  assert.ok(count(1) > count(0));
});

test('mesma seed produz o mesmo resultado (autoridade do servidor depende disso)', () => {
  const a = resolveLuck(createRng('replay'), possibilities, 10, createLuckState(), { pressure: 0.2, day: 3 });
  const b = resolveLuck(createRng('replay'), possibilities, 10, createLuckState(), { pressure: 0.2, day: 3 });
  assert.equal(a.chosen?.id, b.chosen?.id);
});
