/**
 * Sessao de jogo (sem DOM).
 *
 * Aqui mora o que o cliente faz com o motor: um dia por exploracao, uso de
 * item como acao livre (uma vez por dia por objeto), abandono e recuperacao de
 * coisas no chao, e a decisao explicita sobre pactos oferecidos.
 *
 * Nada de politica automatica: no simulador o motor decide por um bot; aqui
 * quem decide e a pessoa.
 */

import type {
  CharacterState,
  ItemInstance,
  TimeOfDay,
  Weather,
  WorldState,
} from '../model/types.ts';
import { createRng, type Rng } from '../core/rng.ts';
import { createCharacter } from '../model/character.ts';
import { transferItem } from '../model/item.ts';
import { createMvpRegistry } from '../content/index.ts';
import type { ContentRegistry } from '../engine/registry.ts';
import { createContext, type JournalEntry } from '../engine/context.ts';
import { createWorld, rollWorld } from '../engine/simulation.ts';
import { evolveInventory, evolveItem, tickItemCounters } from '../engine/evolution.ts';
import { runReactions } from '../engine/reactions.ts';
import { explore } from '../engine/events.ts';
import { tickPacts } from '../engine/pacts.ts';
import { resolveDeath } from '../engine/death.ts';
import { acceptPact, declinePact } from '../engine/effects.ts';

export const SAVE_KEY = 'anomalia:save:v1';
export const SAVE_VERSION = 1;

export interface LogDay {
  day: number;
  weather: Weather;
  timeOfDay: TimeOfDay;
  lines: string[];
}

export interface SaveState {
  version: number;
  seed: string;
  /** Numero de sorteios ja consumidos: e o que torna o save reproduzivel. */
  draws: number;
  character: CharacterState;
  world: WorldState;
  /** Coisas largadas por aqui. Continuam mudando sem dono. */
  ground: ItemInstance[];
  log: LogDay[];
  usedToday: string[];
}

const MAX_LOG_DAYS = 60;

export class GameSession {
  readonly registry: ContentRegistry;
  state: SaveState;
  private rng: Rng;

  constructor(state?: SaveState, registry?: ContentRegistry) {
    this.registry = registry ?? createMvpRegistry();
    this.state = state ?? GameSession.newState();
    this.rng = GameSession.rngFor(this.state.seed, this.state.draws);
  }

  static newState(seed = `anomalia-${Date.now()}-${Math.floor(Math.random() * 1e6)}`): SaveState {
    const character = createCharacter('voce', 'Você');
    return {
      version: SAVE_VERSION,
      seed,
      draws: 0,
      character,
      world: createWorld('cidade_cinzenta'),
      ground: [],
      log: [
        {
          day: 1,
          weather: 'CLEAR',
          timeOfDay: 'DAY',
          lines: [
            'Você chegou à Cidade Cinzenta com o que estava no bolso.',
            'As ruas funcionam. Os prédios funcionam. Não há ninguém operando nada disso.',
          ],
        },
      ],
      usedToday: [],
    };
  }

  /**
   * Recria o RNG queimando os sorteios ja gastos. E o jeito mais simples de o
   * save continuar deterministico sem serializar estado interno do gerador.
   */
  private static rngFor(seed: string, draws: number): Rng {
    const rng = createRng(seed);
    for (let i = 0; i < draws; i += 1) rng.next();
    return rng;
  }

  /**
   * O RNG atual foi criado replayando state.draws sorteios, e conta esses
   * sorteios no proprio contador - entao o total e simplesmente o contador
   * dele. Somar os dois duplicaria o numero a cada acao.
   */
  private syncDraws(): void {
    this.state.draws = this.rng.draws;
  }

  get character(): CharacterState {
    return this.state.character;
  }

  get world(): WorldState {
    return this.state.world;
  }

  private context(trigger: Parameters<typeof createContext>[0]['trigger'], journal: JournalEntry[], item?: ItemInstance) {
    return createContext({
      character: this.state.character,
      world: this.state.world,
      registry: this.registry,
      rng: this.rng,
      trigger,
      item,
      journal,
    });
  }

  private narrate(journal: JournalEntry[]): string[] {
    return journal.filter((entry) => !entry.debug).map((entry) => entry.text);
  }

  /** Um dia inteiro: o tempo passa, voce sai, e o que mudou volta com voce. */
  explore(): string[] {
    const journal: JournalEntry[] = [];
    const { character, world } = this.state;

    world.day += 1;
    character.day = world.day;
    rollWorld(world, this.rng);

    tickItemCounters(character.inventory, this.state.usedToday);
    tickItemCounters(this.state.ground, []);
    this.state.usedToday = [];

    const tick = this.context({ kind: 'TICK' }, journal);
    tickPacts(tick);
    evolveInventory(tick, 'TICK');
    runReactions(tick);

    const exploring = this.context({ kind: 'EXPLORE' }, journal);
    explore(exploring);
    runReactions(exploring);
    evolveInventory(exploring, 'PHENOMENON');

    for (const item of this.state.ground) {
      const abandoned = this.context({ kind: 'TICK' }, journal, item);
      evolveItem(item, 'ABANDONED', abandoned);
    }

    if (!character.alive) {
      const dying = this.context({ kind: 'DEATH' }, journal);
      resolveDeath(dying, 'A Cidade Cinzenta cobrou.');
      runReactions(dying);
    }

    const lines = this.narrate(journal);
    this.state.log.push({ day: world.day, weather: world.weather, timeOfDay: world.timeOfDay, lines });
    if (this.state.log.length > MAX_LOG_DAYS) this.state.log = this.state.log.slice(-MAX_LOG_DAYS);

    this.syncDraws();
    return lines;
  }

  usedTodayIds(): string[] {
    return [...this.state.usedToday];
  }

  /** Usar e acao livre, uma vez por dia por objeto - senao da para forcar destino. */
  useItem(instanceId: string): string[] {
    const item = this.state.character.inventory.find((entry) => entry.instanceId === instanceId);
    if (!item) return [];
    if (this.state.usedToday.includes(instanceId)) return ['Você já mexeu nisso hoje.'];

    const journal: JournalEntry[] = [];
    item.counters.uses += 1;
    this.state.usedToday.push(instanceId);

    const context = this.context({ kind: 'ITEM_USED', itemInstanceId: instanceId }, journal, item);
    evolveItem(item, 'USE', context);
    runReactions(context);

    const lines = this.narrate(journal);
    this.appendToday(lines.length > 0 ? lines : ['Nada aconteceu. Ainda.']);
    this.syncDraws();
    return lines;
  }

  /** Largar e jogada legitima: coisa esquecida no chao vira outra coisa. */
  dropItem(instanceId: string): string[] {
    const { character, world } = this.state;
    const index = character.inventory.findIndex((entry) => entry.instanceId === instanceId);
    if (index < 0) return [];
    const [item] = character.inventory.splice(index, 1);
    if (!item) return [];

    item.previousOwners.push(character.id);
    item.ownerId = null;
    item.location = world.regionId;
    item.counters.daysAbandoned = 0;
    item.history.push({ day: world.day, text: 'Foi deixado para trás.', ownerId: null });
    this.state.ground.push(item);

    const lines = ['Você deixou isso para trás.'];
    this.appendToday(lines);
    return lines;
  }

  pickUpItem(instanceId: string): string[] {
    const index = this.state.ground.findIndex((entry) => entry.instanceId === instanceId);
    if (index < 0) return [];
    const [item] = this.state.ground.splice(index, 1);
    if (!item) return [];

    transferItem(item, this.state.character.id, this.state.world.day);
    this.state.character.inventory.push(item);

    const lines = ['Você pegou de volta. Não parece exatamente o mesmo objeto.'];
    this.appendToday(lines);
    return lines;
  }

  acceptOffer(pactId: string): string[] {
    const journal: JournalEntry[] = [];
    const context = this.context({ kind: 'PACT_MADE' }, journal);
    acceptPact(context, pactId);
    runReactions(context);
    const lines = this.narrate(journal);
    this.appendToday(lines);
    this.syncDraws();
    return lines;
  }

  declineOffer(pactId: string): string[] {
    declinePact(this.state.character, pactId);
    const lines = ['Você recusou. A oferta não foi repetida.'];
    this.appendToday(lines);
    return lines;
  }

  private appendToday(lines: string[]): void {
    if (lines.length === 0) return;
    const today = this.state.log[this.state.log.length - 1];
    if (today && today.day === this.state.world.day) today.lines.push(...lines);
    else
      this.state.log.push({
        day: this.state.world.day,
        weather: this.state.world.weather,
        timeOfDay: this.state.world.timeOfDay,
        lines,
      });
  }

  toJSON(): string {
    return JSON.stringify(this.state);
  }

  static fromJSON(text: string, registry?: ContentRegistry): GameSession | null {
    try {
      const parsed = JSON.parse(text) as SaveState;
      if (!parsed || parsed.version !== SAVE_VERSION || !parsed.character) return null;
      return new GameSession(parsed, registry);
    } catch {
      return null;
    }
  }
}
