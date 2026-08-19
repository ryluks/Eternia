import test from 'node:test';
import assert from 'node:assert/strict';

import { createRng } from '../src/core/rng.ts';
import { evolveItem, tickItemCounters } from '../src/engine/evolution.ts';
import { itemDisplayName, visibleHistory, recordMemory, transferItem } from '../src/model/item.ts';
import { giveItem, makeCharacter, makeContext, registry } from './helpers.ts';

test('duas instancias do mesmo tipo tomam caminhos diferentes', () => {
  const usuario = makeCharacter({ ESSENCE: 50 }, 'usuario');
  const esquecido = makeCharacter({ ESSENCE: 50 }, 'esquecido');
  const rng = createRng('itens');

  const usadaId = giveItem(usuario, rng, 'lanterna_vazia');
  const esquecidaId = giveItem(esquecido, rng, 'lanterna_vazia');

  const usada = usuario.inventory.find((item) => item.instanceId === usadaId)!;
  const parada = esquecido.inventory.find((item) => item.instanceId === esquecidaId)!;

  usada.counters.uses = 5;
  const usoContext = makeContext(usuario, { kind: 'ITEM_USED' }, { itemInstanceId: usadaId });
  assert.ok(evolveItem(usada, 'USE', usoContext));
  assert.equal(usada.state, 'gasta');

  parada.counters.daysUnused = 9;
  const tickContext = makeContext(esquecido, { kind: 'TICK' }, { itemInstanceId: esquecidaId });
  assert.ok(evolveItem(parada, 'TICK', tickContext));
  assert.equal(parada.state, 'silenciosa');

  assert.notEqual(itemDisplayName(usada, registry), itemDisplayName(parada, registry));
});

test('a lanterna gasta so acorda perto de um fenomeno com Essencia suficiente', () => {
  const fraco = makeCharacter({ ESSENCE: 10 }, 'fraco');
  const forte = makeCharacter({ ESSENCE: 60 }, 'forte');
  const rng = createRng('acorda');

  const fracoId = giveItem(fraco, rng, 'lanterna_vazia', 'gasta');
  const forteId = giveItem(forte, rng, 'lanterna_vazia', 'gasta');

  const lanternaFraca = fraco.inventory[0]!;
  const lanternaForte = forte.inventory[0]!;

  assert.equal(evolveItem(lanternaFraca, 'PHENOMENON', makeContext(fraco, { kind: 'EXPLORE' }, { itemInstanceId: fracoId })), null);
  assert.ok(evolveItem(lanternaForte, 'PHENOMENON', makeContext(forte, { kind: 'EXPLORE' }, { itemInstanceId: forteId })));
  assert.equal(lanternaForte.state, 'desperta');
});

test('o item guarda historico, e a memoria oculta nao aparece para o portador', () => {
  const character = makeCharacter({}, 'dono');
  const rng = createRng('memoria');
  giveItem(character, rng, 'relogio_sem_ponteiros');
  const relogio = character.inventory[0]!;

  recordMemory(relogio, 3, 'Alguem falou com ele enquanto voce dormia.', true);
  recordMemory(relogio, 4, 'Parou por um instante e voltou.', false);

  const visivel = visibleHistory(relogio).map((entry) => entry.text);
  assert.ok(visivel.includes('Parou por um instante e voltou.'));
  assert.ok(!visivel.includes('Alguem falou com ele enquanto voce dormia.'));
});

test('transferencia registra os proprietarios anteriores', () => {
  const a = makeCharacter({}, 'a');
  const rng = createRng('troca');
  giveItem(a, rng, 'radio_perdido');
  const radio = a.inventory[0]!;

  transferItem(radio, 'b', 5);
  transferItem(radio, 'c', 9);

  assert.deepEqual(radio.previousOwners, ['a', 'b']);
  assert.equal(radio.counters.transfers, 2);
});

test('contadores de tempo separam item usado de item esquecido', () => {
  const character = makeCharacter({}, 'contador');
  const rng = createRng('contadores');
  const usadoId = giveItem(character, rng, 'moeda_de_dois_destinos');
  giveItem(character, rng, 'fio_vermelho');

  tickItemCounters(character.inventory, [usadoId]);
  tickItemCounters(character.inventory, [usadoId]);

  const usado = character.inventory[0]!;
  const esquecido = character.inventory[1]!;
  assert.equal(usado.counters.daysUnused, 0);
  assert.equal(esquecido.counters.daysUnused, 2);
  assert.equal(esquecido.counters.daysInState, 2);
});

test('a chave que nao deve ser usada cobra caro quando usada', () => {
  const character = makeCharacter({ INSTABILITY: 10 }, 'curioso');
  const rng = createRng('chave');
  const chaveId = giveItem(character, rng, 'chave_que_nao_deve_ser_usada');
  giveItem(character, rng, 'coracao_de_pedra');

  const chave = character.inventory[0]!;
  const context = makeContext(character, { kind: 'ITEM_USED' }, { itemInstanceId: chaveId });
  assert.ok(evolveItem(chave, 'USE', context));

  assert.equal(chave.state, 'usada');
  assert.ok(character.marks.some((mark) => mark.id === 'atravessou_a_porta_errada'));
  assert.equal(character.attributes.INSTABILITY.base, 30);
  assert.equal(character.inventory.length, 1);
});
