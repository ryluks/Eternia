import test from 'node:test';
import assert from 'node:assert/strict';

import { computeAttributes, computeOriginShare, createAttributeSheet, clampAttribute } from '../src/core/attributes.ts';
import { computeCharacterAttributes } from '../src/model/character.ts';
import { createRng } from '../src/core/rng.ts';
import { giveItem, makeCharacter, registry } from './helpers.ts';

test('Sorte e o unico atributo que pode ser negativo', () => {
  assert.equal(clampAttribute('LUCK', -50), -50);
  assert.equal(clampAttribute('BODY', -50), 0);
  assert.equal(clampAttribute('LUCK', -200), -100);
});

test('a origem do atributo e registrada junto com o valor', () => {
  const sheet = createAttributeSheet({ BODY: 40 });
  sheet.BODY.modifiers.push({ value: 10, source: 'TRAINING', sourceId: 'treino' });
  sheet.BODY.modifiers.push({ value: 15, source: 'MUTATION', sourceId: 'corpo_mineral' });
  sheet.BODY.modifiers.push({ value: 5, source: 'RELIC', sourceId: 'coracao' });

  const computed = computeAttributes(sheet, [], 1);
  assert.equal(computed.BODY.value, 70);

  const share = computed.BODY.originShare;
  assert.equal(Math.round((share.MUTATION ?? 0) * 100), 21);
  assert.equal(Math.round((share.TRAINING ?? 0) * 100), 14);
  assert.ok((share.BASE ?? 0) > 0.5);
});

test('dois Corpos 70 com origens diferentes sao personagens diferentes', () => {
  const treinado = createAttributeSheet({ BODY: 40 });
  treinado.BODY.modifiers.push({ value: 30, source: 'TRAINING', sourceId: 'treino' });

  const mutado = createAttributeSheet({ BODY: 40 });
  mutado.BODY.modifiers.push({ value: 30, source: 'MUTATION', sourceId: 'corpo_mineral' });

  const a = computeAttributes(treinado, [], 1).BODY;
  const b = computeAttributes(mutado, [], 1).BODY;

  assert.equal(a.value, b.value);
  assert.notDeepEqual(a.originShare, b.originShare);
});

test('modificadores temporarios expiram', () => {
  const sheet = createAttributeSheet({ MIND: 40 });
  sheet.MIND.modifiers.push({ value: 10, source: 'ENCOUNTER', sourceId: 'x', expiresOnDay: 5 });
  assert.equal(computeAttributes(sheet, [], 4).MIND.value, 50);
  assert.equal(computeAttributes(sheet, [], 5).MIND.value, 40);
});

test('itens carregados entram como modificadores dinamicos e saem ao serem largados', () => {
  const character = makeCharacter({ BODY: 40 });
  const rng = createRng('dyn');
  const instanceId = giveItem(character, rng, 'coracao_de_pedra');

  const withItem = computeCharacterAttributes(character, registry).BODY;
  assert.equal(withItem.value, 46);
  assert.ok((withItem.originShare.RELIC ?? 0) > 0);

  character.inventory = character.inventory.filter((item) => item.instanceId !== instanceId);
  assert.equal(computeCharacterAttributes(character, registry).BODY.value, 40);
});

test('participacao de origem ignora atributos zerados sem divisao por zero', () => {
  assert.deepEqual(computeOriginShare(0, []), {});
});
