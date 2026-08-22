import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSession } from '../src/ui/session.ts';
import { identitySignature } from '../src/model/character.ts';

/**
 * Testes do jogo, e nao do motor: o que o jogador aperta precisa produzir
 * consequencia, salvar e voltar igual.
 */

function play(seed: string, days: number): GameSession {
  const session = new GameSession({ ...GameSession.newState(seed) });
  for (let i = 0; i < days; i += 1) session.explore();
  return session;
}

test('explorar faz o dia passar e devolve narrativa', () => {
  const session = play('teste-a', 1);
  assert.equal(session.world.day, 2);
  assert.equal(session.character.day, 2);
  assert.ok(session.state.log.length >= 2);
});

test('o save volta exatamente igual, inclusive o proximo sorteio', () => {
  const original = play('teste-save', 10);
  const restored = GameSession.fromJSON(original.toJSON());
  assert.ok(restored);

  const a = original.explore();
  const b = restored!.explore();

  assert.deepEqual(a, b);
  assert.equal(identitySignature(original.character), identitySignature(restored!.character));
});

test('save de versao desconhecida e recusado em vez de quebrar', () => {
  assert.equal(GameSession.fromJSON('{"version":99}'), null);
  assert.equal(GameSession.fromJSON('nao e json'), null);
});

test('usar um item so vale uma vez por dia', () => {
  const session = play('teste-uso', 12);
  const item = session.character.inventory[0];
  if (!item) return; // 12 dias sem achar nada e possivel, mas raro
  const before = item.counters.uses;
  session.useItem(item.instanceId);
  const repeated = session.useItem(item.instanceId);
  assert.equal(item.counters.uses, before + 1);
  assert.match(repeated.join(' '), /já mexeu/i);
});

test('largar e pegar de volta mantem uma unica instancia do item', () => {
  const session = play('teste-chao', 12);
  const item = session.character.inventory[0];
  if (!item) return;
  const id = item.instanceId;

  session.dropItem(id);
  assert.equal(session.character.inventory.some((entry) => entry.instanceId === id), false);
  assert.equal(session.state.ground.some((entry) => entry.instanceId === id), true);

  session.pickUpItem(id);
  assert.equal(session.character.inventory.filter((entry) => entry.instanceId === id).length, 1);
  assert.equal(session.state.ground.length, 0);
  const recovered = session.character.inventory.find((entry) => entry.instanceId === id)!;
  assert.ok(recovered.previousOwners.length >= 1, 'o item lembra que foi largado');
});

test('pacto so entra depois de aceite explicito', () => {
  const session = new GameSession({ ...GameSession.newState('teste-pacto') });
  for (let i = 0; i < 40 && session.character.pendingOffers.length === 0; i += 1) session.explore();
  const offer = session.character.pendingOffers[0];
  if (!offer) return;

  assert.equal(session.character.pacts.length, 0, 'oferta nao vira pacto sozinha');
  session.acceptOffer(offer.pactId);
  assert.equal(session.character.pacts.some((pact) => pact.id === offer.pactId), true);
});

test('trinta dias produzem historia, e nao so numeros', () => {
  const session = play('teste-historia', 30);
  const character = session.character;
  assert.ok(character.timeline.length >= 5);
  assert.ok(character.counters.explorations === 30);
  assert.ok(character.marks.length + character.mutations.length + character.knowledge.length > 0);
});
