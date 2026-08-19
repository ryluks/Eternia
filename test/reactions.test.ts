import test from 'node:test';
import assert from 'node:assert/strict';

import { createRng } from '../src/core/rng.ts';
import { runReactions, findMatchingReactions } from '../src/engine/reactions.ts';
import { applyEffect, applyEffects } from '../src/engine/effects.ts';
import { evaluateCondition } from '../src/engine/conditions.ts';
import { giveItem, makeCharacter, makeContext } from './helpers.ts';

test('REFLEXO + INTERNO + Instabilidade alta + dano por CALOR = Carne de Vidro', () => {
  const character = makeCharacter({ INSTABILITY: 70, BODY: 60 }, 'vidro');
  const rng = createRng('carne');
  giveItem(character, rng, 'parasita_espelhado');
  giveItem(character, rng, 'coracao_de_pedra');

  const context = makeContext(character, { kind: 'DAMAGE' });
  applyEffect({ kind: 'damage', damageType: 'CALOR', amount: 5 }, context, 'teste');
  const resultado = runReactions(context);

  assert.ok(resultado.fired.some((entry) => entry.id === 'carne_de_vidro'));
  assert.ok(character.mutations.some((mutation) => mutation.id === 'carne_de_vidro'));
});

test('sem uma das partes da combinacao, a reacao nao acontece', () => {
  const character = makeCharacter({ INSTABILITY: 70, BODY: 60 }, 'sem_reflexo');
  const rng = createRng('sem');
  giveItem(character, rng, 'coracao_de_pedra');

  const context = makeContext(character, { kind: 'DAMAGE' });
  applyEffect({ kind: 'damage', damageType: 'CALOR', amount: 5 }, context, 'teste');
  runReactions(context);

  assert.ok(!character.mutations.some((mutation) => mutation.id === 'carne_de_vidro'));
});

test('o jogador recebe pista narrativa, nao formula', () => {
  const character = makeCharacter({ INSTABILITY: 70, BODY: 60 }, 'pista');
  const rng = createRng('pista');
  giveItem(character, rng, 'parasita_espelhado');
  giveItem(character, rng, 'coracao_de_pedra');

  const context = makeContext(character, { kind: 'DAMAGE' });
  applyEffect({ kind: 'damage', damageType: 'CALOR', amount: 5 }, context, 'teste');
  runReactions(context);

  const pistas = character.seenClues.join(' ');
  assert.ok(pistas.length > 0);
  assert.ok(!/[<>]|\+\d|Instabilidade > /.test(pistas), `pista vazou numero: ${pistas}`);
});

test('reacao marcada como once nao repete', () => {
  const character = makeCharacter({ INSTABILITY: 70, BODY: 60 }, 'once');
  const rng = createRng('once');
  giveItem(character, rng, 'parasita_espelhado');
  giveItem(character, rng, 'coracao_de_pedra');

  const primeiro = makeContext(character, { kind: 'DAMAGE' });
  applyEffect({ kind: 'damage', damageType: 'CALOR', amount: 5 }, primeiro, 'teste');
  runReactions(primeiro);

  const segundo = makeContext(character, { kind: 'DAMAGE' });
  applyEffect({ kind: 'damage', damageType: 'CALOR', amount: 5 }, segundo, 'teste');
  const resultado = runReactions(segundo);

  assert.ok(!resultado.fired.some((entry) => entry.id === 'carne_de_vidro'));
});

test('cooldown segura a reacao pelo numero de dias declarado', () => {
  const character = makeCharacter({ INSTABILITY: 50 }, 'cooldown');
  const rng = createRng('cool');
  giveItem(character, rng, 'parasita_espelhado');
  giveItem(character, rng, 'espelho_que_nao_reflete');

  const dia3 = makeContext(character, { kind: 'TICK' }, { day: 3 });
  assert.ok(runReactions(dia3).fired.some((entry) => entry.id === 'eco_do_reflexo'));

  const dia5 = makeContext(character, { kind: 'TICK' }, { day: 5 });
  assert.ok(!runReactions(dia5).fired.some((entry) => entry.id === 'eco_do_reflexo'));

  const dia9 = makeContext(character, { kind: 'TICK' }, { day: 9 });
  assert.ok(runReactions(dia9).fired.some((entry) => entry.id === 'eco_do_reflexo'));
});

test('a origem do Corpo decide a reacao, e nao o valor do Corpo', () => {
  const treinado = makeCharacter({ BODY: 60 }, 'treinado');
  applyEffects(
    [
      { kind: 'attrModifier', attribute: 'BODY', value: 30, source: 'TRAINING', sourceId: 'treino' },
    ],
    makeContext(treinado),
    'teste',
  );

  const mutado = makeCharacter({ BODY: 60 }, 'mutado');
  applyEffects(
    [
      { kind: 'attrModifier', attribute: 'BODY', value: 30, source: 'MUTATION', sourceId: 'algo' },
    ],
    makeContext(mutado),
    'teste',
  );

  const condicao = {
    kind: 'attrOrigin',
    attribute: 'BODY',
    source: 'MUTATION',
    op: '>',
    value: 0.3,
  } as const;

  assert.equal(evaluateCondition(condicao, makeContext(treinado)), false);
  assert.equal(evaluateCondition(condicao, makeContext(mutado)), true);
});

test('a reacao descoberta entra na lista de descobertas do jogador', () => {
  const character = makeCharacter({ INSTABILITY: 50 }, 'descobre');
  const rng = createRng('descobre');
  giveItem(character, rng, 'parasita_espelhado');
  giveItem(character, rng, 'espelho_que_nao_reflete');

  const context = makeContext(character, { kind: 'TICK' }, { day: 4 });
  const disponiveis = findMatchingReactions(context, 'TICK').map((reaction) => reaction.id);
  assert.ok(disponiveis.includes('eco_do_reflexo'));

  runReactions(context);
  assert.ok(character.discoveredReactions.includes('eco_do_reflexo'));
});
