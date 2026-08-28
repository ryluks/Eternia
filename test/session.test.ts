import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSession } from '../src/ui/session.ts';
import { computeCharacterAttributes, identitySignature } from '../src/model/character.ts';

/**
 * Testes do jogo, e nao do motor: o que o jogador aperta precisa produzir
 * consequencia, salvar e voltar igual.
 */

/** Joga como um jogador apressado: vai a um lugar, escolhe, e dorme. */
function play(seed: string, days: number): GameSession {
  const session = new GameSession({ ...GameSession.newState(seed) });
  for (let day = 0; day < days; day += 1) {
    while (session.actionsLeft > 0) {
      const places = session.locations();
      const place = places[(day + session.actionsLeft) % places.length]!;
      session.visit(place.id);
      const choices = session.choices();
      if (choices.length > 0) session.act(choices[0]!.id);
      else if (session.pending) session.walkAway();
    }
    session.sleep();
  }
  return session;
}

test('o dia tem acoes: ir a um lugar gasta uma, dormir devolve todas', () => {
  const session = new GameSession(GameSession.newState('teste-acoes'));
  assert.equal(session.actionsLeft, 2);

  session.visit('ruas');
  assert.equal(session.actionsLeft, 1);
  if (session.pending) session.act(session.choices()[0]!.id);

  session.sleep();
  assert.equal(session.actionsLeft, 2);
  assert.equal(session.world.day, 2);
});

test('o lugar decide o gancho, e a escolha decide o desfecho', () => {
  const session = new GameSession(GameSession.newState('teste-lugar'));
  const visit = session.visit('tuneis');
  if (!visit.found) return;

  const choices = session.choices();
  assert.ok(choices.length >= 2, 'todo gancho precisa de mais de um caminho');
  assert.ok(choices.some((choice) => choice.risk > 0.4), 'precisa haver um caminho arriscado');
  for (const choice of choices) {
    assert.ok(choice.hints.length > 0, `${choice.id} nao mostra o que pode acontecer`);
  }

  const lines = session.act(choices[0]!.id);
  assert.ok(lines.length > 0);
  assert.equal(session.pending, null);
});

test('arriscar abre possibilidades que a escolha cautelosa nao tem', () => {
  // Ao longo de varios dias, o caminho arriscado precisa mostrar valencias que
  // o caminho cauteloso nao mostra - senao a escolha nao significa nada.
  const session = new GameSession(GameSession.newState('teste-risco'));
  const cauteloso = new Set<string>();
  const arriscado = new Set<string>();

  for (let day = 0; day < 25; day += 1) {
    while (session.actionsLeft > 0) {
      const places = session.locations();
      session.visit(places[day % places.length]!.id);
      const choices = session.choices();
      if (choices.length === 0) {
        if (session.pending) session.walkAway();
        continue;
      }
      const safe = [...choices].sort((a, b) => a.risk - b.risk)[0]!;
      const bold = [...choices].sort((a, b) => b.risk - a.risk)[0]!;
      for (const hint of safe.hints) cauteloso.add(hint.valence);
      for (const hint of bold.hints) arriscado.add(hint.valence);
      session.act(safe.id);
    }
    session.sleep();
  }

  const soDoArriscado = [...arriscado].filter((valence) => !cauteloso.has(valence));
  assert.ok(arriscado.size >= cauteloso.size, 'arriscar deveria abrir o leque, nao fechar');
  assert.ok(soDoArriscado.length > 0 || arriscado.has('STRANGE'), 'arriscar precisa alcancar o estranho');
});

test('o save volta exatamente igual, inclusive o proximo sorteio', () => {
  const original = play('teste-save', 10);
  const restored = GameSession.fromJSON(original.toJSON());
  assert.ok(restored);

  const a = original.sleep();
  const b = restored!.sleep();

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
  // O Mercado e a Estacao sao os lugares que oferecem acordo.
  for (let day = 0; day < 40 && session.character.pendingOffers.length === 0; day += 1) {
    while (session.actionsLeft > 0 && session.character.pendingOffers.length === 0) {
      session.visit(session.actionsLeft === 2 ? 'mercado' : 'estacao');
      const choices = session.choices();
      const bold = [...choices].sort((a, b) => b.risk - a.risk)[0];
      if (bold) session.act(bold.id);
      else if (session.pending) session.walkAway();
    }
    session.sleep();
  }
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
  assert.ok((character.counters.explorations ?? 0) >= 30);
  assert.ok(character.marks.length + character.mutations.length + character.knowledge.length > 0);
});

test('forcar a sorte custa fragmento, vale um dia e muda o que pode acontecer', () => {
  const session = new GameSession(GameSession.newState('teste-forcar'));
  session.character.counters.fragments = 2;

  assert.equal(session.canPushLuck(), true);
  const antes = session.character.attributes.LUCK.modifiers.length;

  session.pushLuck('AVESSO');
  assert.equal(session.fragments, 1);
  assert.equal(session.canPushLuck(), false, 'so uma vez por dia');
  assert.equal(session.character.attributes.LUCK.modifiers.length, antes + 1);

  // o empurrao vale hoje; amanha a Sorte volta ao que era
  const hoje = computeCharacterAttributes(session.character, session.registry).LUCK.value;
  session.sleep();
  const amanha = computeCharacterAttributes(session.character, session.registry).LUCK.value;
  assert.ok(hoje < amanha, 'o avesso precisa ter valido hoje e passado depois');
  assert.equal(session.canPushLuck(), true, 'no dia seguinte da para forcar de novo');
});
