/**
 * Sessao de jogo (sem DOM).
 *
 * O dia nao passa sozinho. Cada dia tem duas acoes; cada acao e uma ida a um
 * lugar da cidade, e cada lugar oferece um gancho que voce resolve escolhendo
 * o que fazer. So depois de gastar as acoes o dia vira - e e no virar do dia
 * que pactos cobram, itens mudam e reacoes acontecem.
 *
 * Nada de politica automatica: no simulador um bot decide; aqui quem decide e
 * a pessoa.
 */

import type {
  CharacterState,
  EventChoice,
  EventDef,
  ItemInstance,
  LocationDef,
  TimeOfDay,
  Weather,
  WorldState,
} from '../model/types.ts';
import { createRng, type Rng } from '../core/rng.ts';
import { createCharacter } from '../model/character.ts';
import { transferItem } from '../model/item.ts';
import { createMvpRegistry } from '../content/index.ts';
import type { ContentRegistry } from '../engine/registry.ts';
import { createContext, log, type JournalEntry } from '../engine/context.ts';
import { createWorld, rollWorld } from '../engine/simulation.ts';
import { evolveInventory, evolveItem, tickItemCounters } from '../engine/evolution.ts';
import { runReactions } from '../engine/reactions.ts';
import {
  availableChoices,
  pickEvent,
  previewPossibilities,
  resolveChoice,
  type PossibilityHint,
} from '../engine/events.ts';
import { tickPacts } from '../engine/pacts.ts';
import { resolveDeath } from '../engine/death.ts';
import { acceptPact, declinePact } from '../engine/effects.ts';

export const SAVE_KEY = 'anomalia:save:v2';
export const SAVE_VERSION = 2;

/** Duas idas por dia. E o que faz escolher o lugar significar alguma coisa. */
export const ACTIONS_PER_DAY = 2;

export interface LogDay {
  day: number;
  weather: Weather;
  timeOfDay: TimeOfDay;
  lines: string[];
}

export interface PendingEvent {
  eventId: string;
  locationId: string | null;
  intro: string;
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
  actions: number;
  pending: PendingEvent | null;
  visitedToday: string[];
  /** Ja forcou a sorte hoje? Vale uma vez por dia. */
  pushedToday: boolean;
}

export interface ChoiceOption {
  id: string;
  label: string;
  detail?: string;
  risk: number;
  /** O que cabe acontecer se voce escolher isso, dada a sua Sorte. */
  hints: PossibilityHint[];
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
    return {
      version: SAVE_VERSION,
      seed,
      draws: 0,
      character: createCharacter('voce', 'Você'),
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
      actions: ACTIONS_PER_DAY,
      pending: null,
      visitedToday: [],
      pushedToday: false,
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

  get actionsLeft(): number {
    return this.state.actions;
  }

  get pending(): PendingEvent | null {
    return this.state.pending;
  }

  locations(): LocationDef[] {
    return this.registry.regions.get(this.state.world.regionId)?.locations ?? [];
  }

  visitedToday(): string[] {
    return [...this.state.visitedToday];
  }

  usedTodayIds(): string[] {
    return [...this.state.usedToday];
  }

  private context(
    trigger: Parameters<typeof createContext>[0]['trigger'],
    journal: JournalEntry[],
    options: { item?: ItemInstance; locationId?: string } = {},
  ) {
    return createContext({
      character: this.state.character,
      world: this.state.world,
      registry: this.registry,
      rng: this.rng,
      trigger,
      item: options.item,
      locationId: options.locationId,
      journal,
    });
  }

  private narrate(journal: JournalEntry[]): string[] {
    return journal.filter((entry) => !entry.debug).map((entry) => entry.text);
  }

  private event(eventId: string): EventDef | undefined {
    return this.registry.events.get(eventId);
  }

  /** Ir a um lugar gasta uma acao e traz um gancho - ou o vazio do lugar. */
  visit(locationId: string): { intro: string; found: boolean } {
    if (this.state.pending || this.state.actions <= 0) return { intro: '', found: false };

    const journal: JournalEntry[] = [];
    const context = this.context({ kind: 'EXPLORE' }, journal, { locationId });
    const event = pickEvent(context, locationId);

    this.state.actions -= 1;
    if (!this.state.visitedToday.includes(locationId)) this.state.visitedToday.push(locationId);

    const place = this.locations().find((entry) => entry.id === locationId);
    if (!event) {
      const text = `${place?.name ?? 'O lugar'}: hoje não havia nada ali além do próprio lugar.`;
      this.appendToday([text]);
      this.syncDraws();
      return { intro: text, found: false };
    }

    this.state.pending = { eventId: event.id, locationId, intro: event.intro };
    this.appendToday([event.intro]);
    this.syncDraws();
    return { intro: event.intro, found: true };
  }

  /**
   * O que da para fazer diante do gancho, e o que cabe acontecer em cada
   * caminho. As dicas nao sao probabilidade: sao o espaco de possibilidades.
   */
  choices(): ChoiceOption[] {
    const pending = this.state.pending;
    if (!pending) return [];
    const event = this.event(pending.eventId);
    if (!event) return [];

    const journal: JournalEntry[] = [];
    const context = this.context({ kind: 'EXPLORE' }, journal, {
      locationId: pending.locationId ?? undefined,
    });

    return availableChoices(context, event).map((choice) => ({
      id: choice.id,
      label: choice.label,
      detail: choice.detail,
      risk: choice.risk ?? 0,
      hints: previewPossibilities(context, event, choice),
    }));
  }

  get fragments(): number {
    return this.state.character.counters.fragments ?? 0;
  }

  /** Da para forcar a sorte: um fragmento, uma vez por dia. */
  canPushLuck(): boolean {
    return !this.state.pushedToday && this.fragments >= 1;
  }

  /**
   * Empurrar a Sorte para um lado ou para o outro por um dia.
   *
   * O avesso nao e o lado "ruim": Sorte negativa abre desfechos que ninguem
   * com Sorte alta consegue encontrar (sec. 4). Pagar para descer e uma jogada
   * legitima - e cara.
   */
  pushLuck(direction: 'SORTE' | 'AVESSO'): string[] {
    if (!this.canPushLuck()) return [];
    const { character, world } = this.state;

    character.counters.fragments = this.fragments - 1;
    this.state.pushedToday = true;
    character.attributes.LUCK.modifiers.push({
      value: direction === 'SORTE' ? 22 : -22,
      source: 'EVENT',
      sourceId: 'forcar_a_sorte',
      note: direction === 'SORTE' ? 'você forçou a coincidência' : 'você forçou o avesso',
      expiresOnDay: world.day + 1,
    });

    const lines = [
      direction === 'SORTE'
        ? 'Você gastou um fragmento e as coisas começaram a cair do seu lado.'
        : 'Você gastou um fragmento e o dia inteiro entortou junto com você.',
    ];
    this.appendToday(lines);
    return lines;
  }

  /** Resolve o gancho com a escolha do jogador. */
  act(choiceId: string): string[] {
    const pending = this.state.pending;
    if (!pending) return [];
    const event = this.event(pending.eventId);
    if (!event) {
      this.state.pending = null;
      return [];
    }

    const journal: JournalEntry[] = [];
    const context = this.context({ kind: 'EXPLORE' }, journal, {
      locationId: pending.locationId ?? undefined,
    });
    const choice: EventChoice | null = (event.choices ?? []).find((entry) => entry.id === choiceId) ?? null;

    const result = resolveChoice(context, event, choice);
    if (result.excluded.length > 0) {
      // Saber que faltou pouco importa tanto quanto o desfecho: e assim que o
      // jogador percebe que a Sorte decide o que cabe acontecer.
      log(context, 'Ficou uma possibilidade fora do seu alcance.');
    }
    runReactions(context);
    evolveInventory(context, 'PHENOMENON');

    if (!this.state.character.alive) {
      const dying = this.context({ kind: 'DEATH' }, journal);
      resolveDeath(dying, 'A Cidade Cinzenta cobrou.');
      runReactions(dying);
      // Morrer encerra o dia: voce volta amanha, em outro lugar.
      this.state.actions = 0;
    }

    this.state.pending = null;
    const lines = this.narrate(journal);
    this.appendToday(lines);
    this.syncDraws();
    return lines;
  }

  /** Desistir do gancho devolve a acao pela metade: o dia continua. */
  walkAway(): string[] {
    if (!this.state.pending) return [];
    this.state.pending = null;
    const lines = ['Você deu meia-volta antes de descobrir o que era.'];
    this.appendToday(lines);
    return lines;
  }

  /** Dormir e o que faz o dia virar: pactos cobram, coisas mudam. */
  sleep(): string[] {
    const journal: JournalEntry[] = [];
    const { character, world } = this.state;

    this.state.pending = null;
    world.day += 1;
    character.day = world.day;
    rollWorld(world, this.rng);

    tickItemCounters(character.inventory, this.state.usedToday);
    tickItemCounters(this.state.ground, []);
    this.state.usedToday = [];
    this.state.visitedToday = [];
    this.state.actions = ACTIONS_PER_DAY;
    this.state.pushedToday = false;

    const tick = this.context({ kind: 'TICK' }, journal);
    tickPacts(tick);
    evolveInventory(tick, 'TICK');
    runReactions(tick);

    for (const item of this.state.ground) {
      const abandoned = this.context({ kind: 'TICK' }, journal, { item });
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

  /** Usar e acao livre, uma vez por dia por objeto - senao da para forcar destino. */
  useItem(instanceId: string): string[] {
    const item = this.state.character.inventory.find((entry) => entry.instanceId === instanceId);
    if (!item) return [];
    if (this.state.usedToday.includes(instanceId)) return ['Você já mexeu nisso hoje.'];

    const journal: JournalEntry[] = [];
    item.counters.uses += 1;
    this.state.usedToday.push(instanceId);

    const context = this.context({ kind: 'ITEM_USED', itemInstanceId: instanceId }, journal, { item });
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
