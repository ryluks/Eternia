import test from 'node:test';
import assert from 'node:assert/strict';

import { createRng } from '../src/core/rng.ts';
import {
  executeEncounter,
  findDuplicatedItems,
  openProximitySession,
  type ServerState,
} from '../src/engine/encounters.ts';
import { createWorld } from '../src/engine/simulation.ts';
import type { EncounterRequest } from '../src/model/types.ts';
import { giveItem, makeCharacter, registry } from './helpers.ts';

function makeServer(): { server: ServerState; itemA: string; itemB: string } {
  const rng = createRng('server');
  const a = makeCharacter({}, 'a');
  const b = makeCharacter({}, 'b');
  const itemA = giveItem(a, rng, 'relogio_sem_ponteiros');
  const itemB = giveItem(b, rng, 'lanterna_vazia');

  const server: ServerState = {
    characters: new Map([
      ['a', a],
      ['b', b],
    ]),
    sessions: new Map(),
    world: createWorld('cidade_cinzenta'),
    registry,
  };
  return { server, itemA, itemB };
}

function tradeRequest(sessionId: string, itemA: string, itemB: string): EncounterRequest {
  return {
    sessionId,
    kind: 'DIRECT_TRADE',
    a: { playerId: 'a', offeredItemId: itemA, consent: true },
    b: { playerId: 'b', offeredItemId: itemB, consent: true },
  };
}

test('troca direta e atomica e nao duplica item', () => {
  const { server, itemA, itemB } = makeServer();
  const session = openProximitySession(server, createRng('sess'), 'a', 'b');

  const result = executeEncounter(server, tradeRequest(session.id, itemA, itemB), createRng('troca'));
  assert.equal(result.ok, true);

  const a = server.characters.get('a')!;
  const b = server.characters.get('b')!;
  assert.deepEqual(a.inventory.map((item) => item.instanceId), [itemB]);
  assert.deepEqual(b.inventory.map((item) => item.instanceId), [itemA]);
  assert.deepEqual(findDuplicatedItems(server), []);
});

test('a sessao de proximidade so vale uma vez', () => {
  const { server, itemA, itemB } = makeServer();
  const session = openProximitySession(server, createRng('sess'), 'a', 'b');

  executeEncounter(server, tradeRequest(session.id, itemA, itemB), createRng('t1'));
  const repeat = executeEncounter(server, tradeRequest(session.id, itemB, itemA), createRng('t2'));

  assert.equal(repeat.ok, false);
  assert.equal(repeat.reason, 'SESSION_CONSUMED');
});

test('sessao expirada e recusada', () => {
  const { server, itemA, itemB } = makeServer();
  const session = openProximitySession(server, createRng('sess'), 'a', 'b');
  server.world.day = session.expiresOnDay + 1;

  const result = executeEncounter(server, tradeRequest(session.id, itemA, itemB), createRng('t'));
  assert.equal(result.reason, 'SESSION_EXPIRED');
});

test('um terceiro jogador nao entra na sessao de outros dois', () => {
  const { server, itemA, itemB } = makeServer();
  const c = makeCharacter({}, 'c');
  server.characters.set('c', c);
  const session = openProximitySession(server, createRng('sess'), 'a', 'b');

  const request = tradeRequest(session.id, itemA, itemB);
  request.b.playerId = 'c';
  const result = executeEncounter(server, request, createRng('t'));
  assert.equal(result.reason, 'PLAYER_MISMATCH');
});

test('sem consentimento dos dois lados, nada acontece', () => {
  const { server, itemA, itemB } = makeServer();
  const session = openProximitySession(server, createRng('sess'), 'a', 'b');

  const request = tradeRequest(session.id, itemA, itemB);
  request.b.consent = false;
  const result = executeEncounter(server, request, createRng('t'));

  assert.equal(result.reason, 'MISSING_CONSENT');
  assert.equal(server.characters.get('a')!.inventory[0]!.instanceId, itemA);
});

test('nao da para oferecer um item que nao e seu', () => {
  const { server, itemA, itemB } = makeServer();
  const session = openProximitySession(server, createRng('sess'), 'a', 'b');

  const request = tradeRequest(session.id, itemB, itemA);
  const result = executeEncounter(server, request, createRng('t'));

  assert.equal(result.reason, 'ITEM_NOT_OWNED');
  assert.equal(server.characters.get('a')!.inventory[0]!.instanceId, itemA);
  assert.equal(server.characters.get('b')!.inventory[0]!.instanceId, itemB);
});

test('contaminacao exige aceite explicito e informa a consequencia antes', () => {
  const { server } = makeServer();
  const a = server.characters.get('a')!;
  a.mutations.push({ id: 'sangue_de_mercurio', acquiredOnDay: 1, sourceId: 'teste' });
  const session = openProximitySession(server, createRng('sess'), 'a', 'b');

  const semAceite = executeEncounter(
    server,
    {
      sessionId: session.id,
      kind: 'CONTAMINATION',
      a: { playerId: 'a', consent: true },
      b: { playerId: 'b', consent: true },
    },
    createRng('cont'),
  );

  assert.equal(semAceite.ok, false);
  assert.equal(semAceite.reason, 'CONSENT_REQUIRED');
  assert.ok((semAceite.disclosure ?? []).some((line) => line.includes('permanente')));
  assert.equal(server.characters.get('b')!.mutations.length, 0);

  const comAceite = executeEncounter(
    server,
    {
      sessionId: session.id,
      kind: 'CONTAMINATION',
      a: { playerId: 'a', consent: true, acceptsPermanent: true },
      b: { playerId: 'b', consent: true, acceptsPermanent: true },
    },
    createRng('cont2'),
  );

  assert.equal(comAceite.ok, true);
  assert.ok(server.characters.get('b')!.mutations.some((mutation) => mutation.id === 'sangue_de_mercurio'));
});

test('ressonancia compara caracteristicas dos dois jogadores', () => {
  const { server } = makeServer();
  const a = server.characters.get('a')!;
  const b = server.characters.get('b')!;
  a.marks.push({ id: 'cicatriz_solar', acquiredOnDay: 1, sourceId: 'teste' });
  b.mutations.push({ id: 'sangue_de_mercurio', acquiredOnDay: 1, sourceId: 'teste' });

  const session = openProximitySession(server, createRng('sess'), 'a', 'b');
  const result = executeEncounter(
    server,
    {
      sessionId: session.id,
      kind: 'RESONANCE',
      a: { playerId: 'a', consent: true, acceptsPermanent: true },
      b: { playerId: 'b', consent: true, acceptsPermanent: true },
    },
    createRng('res'),
  );

  assert.equal(result.ok, true);
  assert.ok(server.characters.get('a')!.inventory.some((item) => item.typeId === 'fragmento_de_eclipse'));
  assert.ok(server.characters.get('b')!.marks.some((mark) => mark.id === 'cicatriz_solar'));
});

test('troca desconhecida pode transformar os itens, mas nunca cria copias', () => {
  const { server, itemA, itemB } = makeServer();
  const session = openProximitySession(server, createRng('sess'), 'a', 'b');

  const result = executeEncounter(
    server,
    {
      sessionId: session.id,
      kind: 'UNKNOWN_TRADE',
      a: { playerId: 'a', offeredItemId: itemA, consent: true },
      b: { playerId: 'b', offeredItemId: itemB, consent: true },
    },
    createRng('desconhecida'),
  );

  assert.equal(result.ok, true);
  assert.deepEqual(findDuplicatedItems(server), []);
  const total = [...server.characters.values()].reduce((sum, character) => sum + character.inventory.length, 0);
  assert.equal(total, 2);
});
