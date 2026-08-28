/**
 * Tipos centrais de ANOMALIA.
 *
 * Regra de ouro da arquitetura (briefing sec. 28): o nucleo nao conhece
 * conteudo. Todo item, marca, mutacao, pacto, reacao e evento e dado, nao
 * codigo. Este arquivo define o vocabulario que os dados usam.
 */

// ---------------------------------------------------------------------------
// Atributos
// ---------------------------------------------------------------------------

/** Os unicos cinco atributos. Nao adicionar outros (Pilar 1). */
export const ATTRIBUTES = ['BODY', 'MIND', 'ESSENCE', 'INSTABILITY', 'LUCK'] as const;
export type AttributeId = (typeof ATTRIBUTES)[number];

/**
 * A origem de um modificador importa tanto quanto o valor (Pilar 2):
 * dois personagens com CORPO 70 nao sao o mesmo personagem.
 */
export const MODIFIER_SOURCES = [
  'BASE',
  'TRAINING',
  'MUTATION',
  'RELIC',
  'MARK',
  'PACT',
  'EVENT',
  'ENCOUNTER',
  'PROSTHESIS',
  'UNKNOWN',
] as const;
export type ModifierSource = (typeof MODIFIER_SOURCES)[number];

export interface AttributeModifier {
  value: number;
  source: ModifierSource;
  sourceId: string;
  /** Texto curto exibido no perfil; nunca uma formula (Pilar 5). */
  note?: string;
  /** Modificadores temporarios expiram neste dia. */
  expiresOnDay?: number;
}

export interface AttributeState {
  base: number;
  modifiers: AttributeModifier[];
}

export interface ComputedAttribute {
  id: AttributeId;
  base: number;
  value: number;
  modifiers: AttributeModifier[];
  /** Fracao (0..1) do valor total vinda de cada origem. */
  originShare: Partial<Record<ModifierSource, number>>;
}

export type AttributeSheet = Record<AttributeId, AttributeState>;
export type ComputedAttributes = Record<AttributeId, ComputedAttribute>;

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------

/** Tags sao strings livres: conteudo novo nao exige mudanca de nucleo (sec. 8). */
export type Tag = string;

export type TagOwnerKind = 'ITEM' | 'MUTATION' | 'MARK' | 'PACT' | 'REGION' | 'WORLD' | 'CHARACTER';

export interface TagSource {
  kind: TagOwnerKind;
  id: string;
  label: string;
}

export interface TagIndex {
  has(tag: Tag): boolean;
  count(tag: Tag): number;
  sources(tag: Tag): TagSource[];
  all(): Tag[];
}

// ---------------------------------------------------------------------------
// Itens
// ---------------------------------------------------------------------------

export type ItemTransitionTrigger =
  | 'USE'
  | 'IDLE'
  | 'ABANDONED'
  | 'TICK'
  | 'TRANSFER'
  | 'DEATH'
  | 'PHENOMENON'
  | 'ENCOUNTER'
  | 'PROXIMITY';

export interface ItemStateDef {
  id: string;
  name: string;
  description: string;
  tags: Tag[];
  /** Modificadores concedidos enquanto o item estiver carregado. */
  grants?: { attribute: AttributeId; value: number; note?: string }[];
  /** Regras que o item impoe ao portador (Pilar 3). */
  rules?: string[];
  transitions?: ItemTransition[];
}

export interface ItemTransition {
  to: string;
  on: ItemTransitionTrigger[];
  conditions?: Condition[];
  /** Texto narrativo registrado no historico do item. */
  narrative: string;
  effects?: Effect[];
}

export interface ItemType {
  id: string;
  name: string;
  description: string;
  /** Tags presentes em qualquer estado. */
  tags: Tag[];
  initialState: string;
  states: ItemStateDef[];
  /** Itens viajantes sao desenhados para circular entre jogadores (sec. 19). */
  traveler?: boolean;
}

export interface ItemHistoryEntry {
  day: number;
  text: string;
  ownerId?: string | null;
}

export interface ItemMemoryEntry {
  day: number;
  text: string;
  /** Memorias ocultas nunca sao exibidas ao portador (sec. 12). */
  hidden: boolean;
}

export interface ItemCounters {
  uses: number;
  daysInState: number;
  daysUnused: number;
  daysAbandoned: number;
  transfers: number;
  deathsSurvived: number;
}

export interface ItemInstance {
  instanceId: string;
  typeId: string;
  state: string;
  ownerId: string | null;
  /** Regiao onde o item foi deixado, quando sem dono. */
  location: string | null;
  /** Tags adquiridas por esta instancia, alem das do tipo/estado. */
  acquiredTags: Tag[];
  properties: Record<string, number | string | boolean>;
  history: ItemHistoryEntry[];
  memory: ItemMemoryEntry[];
  counters: ItemCounters;
  previousOwners: string[];
  createdAtDay: number;
  modifiedAtDay: number;
}

// ---------------------------------------------------------------------------
// Caracteristicas do personagem
// ---------------------------------------------------------------------------

export interface MarkDef {
  id: string;
  name: string;
  description: string;
  tags: Tag[];
  grants?: { attribute: AttributeId; value: number; note?: string }[];
  rules?: string[];
}

export interface MutationDef {
  id: string;
  name: string;
  description: string;
  tags: Tag[];
  grants?: { attribute: AttributeId; value: number; note?: string }[];
  rules?: string[];
  /** Descricao visual: outro jogador precisa perceber (sec. 27). */
  visual?: string;
}

export type PactStatus = 'ACTIVE' | 'BROKEN' | 'EVOLVED';

export interface PactDef {
  id: string;
  name: string;
  entity: string;
  description: string;
  tags: Tag[];
  benefit: { attribute: AttributeId; value: number; note?: string }[];
  /** Custo aplicado a cada manutencao (tick diario). */
  cost: Effect[];
  /** Condicao que precisa continuar verdadeira; falhar quebra o pacto. */
  condition: Condition[];
  rules?: string[];
  evolvesTo?: string;
  evolutionConditions?: Condition[];
}

export interface KnowledgeDef {
  id: string;
  /** O texto pode ser incompleto ou falso (sec. 15). */
  text: string;
  subject: string;
  tags?: Tag[];
}

export interface MarkRecord {
  id: string;
  acquiredOnDay: number;
  sourceId: string;
}

export interface MutationRecord {
  id: string;
  acquiredOnDay: number;
  sourceId: string;
}

export interface PactRecord {
  id: string;
  status: PactStatus;
  madeOnDay: number;
  /** Preenchido quando o pacto e compartilhado com outro jogador (sec. 18). */
  partnerId?: string;
}

export type KnowledgeCertainty = 'RUMOR' | 'OBSERVED' | 'CONFIRMED' | 'FALSE';

export interface KnowledgeRecord {
  id: string;
  learnedOnDay: number;
  certainty: KnowledgeCertainty;
  /** De onde veio: exploracao propria ou outro jogador (sec. 16). */
  origin: 'SELF' | 'SHARED' | 'ENTITY';
}

export interface RuleRecord {
  id: string;
  sourceKind: TagOwnerKind;
  sourceId: string;
}

// ---------------------------------------------------------------------------
// Sorte
// ---------------------------------------------------------------------------

export type LuckPatternId = 'ASCENDING' | 'CHAOTIC' | 'MIRRORED' | 'EMPTY' | 'FATE_DEBT';

export interface LuckPatternRecord {
  id: LuckPatternId;
  acquiredOnDay: number;
  sourceId: string;
}

export interface LuckLedgerEntry {
  /** Valencia do resultado que gerou a divida/eco. */
  valence: Valence;
  createdOnDay: number;
  dueOnDay: number;
  weight: number;
  reason: string;
}

export interface LuckState {
  patterns: LuckPatternRecord[];
  ledger: LuckLedgerEntry[];
}

export type Valence = 'BOON' | 'NEUTRAL' | 'BANE' | 'STRANGE';

// ---------------------------------------------------------------------------
// Linha de existencia
// ---------------------------------------------------------------------------

export interface TimelineEntry {
  day: number;
  text: string;
  kind: 'ITEM' | 'MARK' | 'MUTATION' | 'PACT' | 'EVENT' | 'REACTION' | 'DEATH' | 'ENCOUNTER' | 'KNOWLEDGE';
}

// ---------------------------------------------------------------------------
// Personagem
// ---------------------------------------------------------------------------

export interface CharacterState {
  id: string;
  name: string;
  day: number;
  attributes: AttributeSheet;
  marks: MarkRecord[];
  mutations: MutationRecord[];
  pacts: PactRecord[];
  /** Pactos oferecidos e ainda nao aceitos: consequencia permanente exige
   *  confirmacao explicita do jogador (sec. 18). */
  pendingOffers: { pactId: string; offeredOnDay: number }[];
  knowledge: KnowledgeRecord[];
  rules: RuleRecord[];
  inventory: ItemInstance[];
  timeline: TimelineEntry[];
  luck: LuckState;
  counters: Record<string, number>;
  /** Reacoes que o jogador ja percebeu (progressao por conhecimento). */
  discoveredReactions: string[];
  /** Pistas narrativas ja mostradas, para nao repetir. */
  seenClues: string[];
  /** Reacoes disparadas e o dia, para cooldown / once. */
  reactionLog: { id: string; day: number }[];
  alive: boolean;
}

// ---------------------------------------------------------------------------
// Mundo
// ---------------------------------------------------------------------------

export type TimeOfDay = 'DAWN' | 'DAY' | 'DUSK' | 'NIGHT';
export type Weather = 'CLEAR' | 'FOG' | 'RAIN' | 'ASH' | 'LONG_NIGHT';

export interface WorldState {
  day: number;
  timeOfDay: TimeOfDay;
  weather: Weather;
  regionId: string;
}

export interface LocationDef {
  id: string;
  name: string;
  tags: Tag[];
  /** Uma linha sobre o lugar. E o que o jogador le antes de decidir ir. */
  hint?: string;
}

export interface RegionDef {
  id: string;
  name: string;
  description: string;
  tags: Tag[];
  locations: LocationDef[];
}

// ---------------------------------------------------------------------------
// Condicoes (DSL de dados)
// ---------------------------------------------------------------------------

export type Comparison = '>' | '>=' | '<' | '<=' | '==' | '!=';

export type Condition =
  | { kind: 'attr'; attribute: AttributeId; op: Comparison; value: number }
  /** Fracao do atributo vinda de uma origem especifica (Pilar 2). */
  | { kind: 'attrOrigin'; attribute: AttributeId; source: ModifierSource; op: Comparison; value: number }
  | { kind: 'tag'; tag: Tag; min?: number; absent?: boolean }
  | { kind: 'item'; typeId?: string; tag?: Tag; state?: string; absent?: boolean }
  | { kind: 'mark'; id: string; absent?: boolean }
  | { kind: 'mutation'; id: string; absent?: boolean }
  | { kind: 'pact'; id: string; status?: PactStatus; absent?: boolean }
  | { kind: 'knowledge'; id: string; absent?: boolean }
  | { kind: 'rule'; id: string; absent?: boolean }
  | { kind: 'luckPattern'; id: LuckPatternId; absent?: boolean }
  | { kind: 'region'; id: string }
  | { kind: 'location'; tag?: Tag; id?: string }
  | { kind: 'weather'; value: Weather }
  | { kind: 'timeOfDay'; value: TimeOfDay }
  | { kind: 'dayCount'; op: Comparison; value: number }
  | { kind: 'counter'; id: string; op: Comparison; value: number }
  | { kind: 'trigger'; trigger: TriggerKind }
  | { kind: 'damageType'; value: Tag }
  | { kind: 'itemCounter'; counter: keyof ItemCounters; op: Comparison; value: number }
  | { kind: 'itemState'; state: string }
  | { kind: 'itemTag'; tag: Tag; absent?: boolean }
  | { kind: 'partnerTag'; tag: Tag; absent?: boolean }
  | { kind: 'chance'; value: number }
  | { kind: 'all'; of: Condition[] }
  | { kind: 'any'; of: Condition[] }
  | { kind: 'not'; of: Condition };

// ---------------------------------------------------------------------------
// Efeitos (DSL de dados)
// ---------------------------------------------------------------------------

export type EffectTarget = 'SELF' | 'TRIGGER_ITEM' | 'PARTNER';

export type Effect =
  | { kind: 'attrBase'; attribute: AttributeId; delta: number }
  | {
      kind: 'attrModifier';
      attribute: AttributeId;
      value: number;
      source: ModifierSource;
      sourceId: string;
      note?: string;
      durationDays?: number;
    }
  | { kind: 'addMark'; id: string }
  | { kind: 'addMutation'; id: string }
  | { kind: 'addRule'; id: string; sourceId: string }
  | { kind: 'removeRule'; id: string }
  | { kind: 'addKnowledge'; id: string; certainty?: KnowledgeCertainty }
  | { kind: 'addLuckPattern'; id: LuckPatternId; sourceId: string }
  | { kind: 'grantItem'; typeId: string; state?: string }
  | { kind: 'transformItem'; to: string; target?: EffectTarget; typeId?: string }
  | { kind: 'destroyItem'; target?: EffectTarget; typeId?: string }
  | { kind: 'loseRandomItem'; tag?: Tag }
  | { kind: 'itemMemory'; text: string; hidden?: boolean; target?: EffectTarget }
  | { kind: 'offerPact'; id: string }
  | { kind: 'breakPact'; id: string }
  | { kind: 'counter'; id: string; delta: number }
  | { kind: 'timeline'; text: string; entryKind?: TimelineEntry['kind'] }
  | { kind: 'clue'; text: string }
  | { kind: 'ledger'; valence: Valence; inDays: number; weight: number; reason: string }
  | { kind: 'damage'; damageType: Tag; amount: number }
  | { kind: 'kill'; reason: string };

// ---------------------------------------------------------------------------
// Reacoes e eventos
// ---------------------------------------------------------------------------

export type TriggerKind =
  | 'TICK'
  | 'EXPLORE'
  | 'ITEM_ACQUIRED'
  | 'ITEM_USED'
  | 'ITEM_TRANSFERRED'
  | 'ATTRIBUTE_CHANGED'
  | 'DAMAGE'
  | 'DEATH'
  | 'ENCOUNTER'
  | 'PACT_MADE';

export interface TriggerInfo {
  kind: TriggerKind;
  itemInstanceId?: string;
  damageType?: Tag;
  attribute?: AttributeId;
  delta?: number;
  partnerId?: string;
}

export interface ReactionDef {
  id: string;
  name: string;
  on: TriggerKind[];
  conditions: Condition[];
  /** Reacoes de prioridade maior sao avaliadas primeiro. */
  priority?: number;
  once?: boolean;
  cooldownDays?: number;
  /**
   * Pista narrativa em vez de numeros (Pilar 5). Reacoes que se repetem devem
   * trazer variantes: ler a mesma frase todo dia mata o misterio.
   */
  clue: string | string[];
  effects: Effect[];
  /** Conhecimento desbloqueado quando o jogador percebe a reacao. */
  revealsKnowledge?: string;
}

export interface EventOutcome {
  id: string;
  /** Desfecho so possivel para esta escolha. Sem isso, vale para qualquer uma. */
  choice?: string;
  valence: Valence;
  weight: number;
  /** Janela de Sorte: fora dela o resultado nao e apenas improvavel, e impossivel. */
  luckWindow?: { min?: number; max?: number };
  /** Resultados comuns somem sob Sorte Vazia. */
  commonplace?: boolean;
  text: string;
  effects: Effect[];
  conditions?: Condition[];
}

/**
 * O que o jogador pode fazer diante de um evento (sec. 4/14).
 *
 * O risco nao e so "chance de dar errado": ele muda QUAIS desfechos conseguem
 * acontecer. Insistir abre o extremo dos dois lados - e e assim que se encontra
 * o que ninguem viu.
 */
export interface EventChoice {
  id: string;
  label: string;
  /** Uma linha dizendo o que essa escolha significa, sem numeros. */
  detail?: string;
  conditions?: Condition[];
  /** 0 = cauteloso, 1 = imprudente. */
  risk?: number;
  /** Custo imediato de escolher, antes do desfecho. */
  effects?: Effect[];
}

export interface EventDef {
  id: string;
  name: string;
  regionId: string;
  /** Onde isso acontece. Sem isso, pode acontecer em qualquer lugar da regiao. */
  locationId?: string;
  choices?: EventChoice[];
  conditions?: Condition[];
  weight?: number;
  intro: string;
  outcomes: EventOutcome[];
}

// ---------------------------------------------------------------------------
// Ressonancia e encontros
// ---------------------------------------------------------------------------

/**
 * Ressonancia (sec. 18): o jogo compara as caracteristicas dos dois jogadores.
 * A regra e simetrica por construcao - o motor testa A/B e depois B/A.
 */
export interface ResonanceDef {
  id: string;
  name: string;
  /** Condicoes sobre quem inicia. */
  self: Condition[];
  /** Condicoes sobre o outro jogador (normalmente 'partnerTag'). */
  partner: Condition[];
  clue: string;
  effectsSelf: Effect[];
  effectsPartner: Effect[];
  /** Ressonancias com consequencia permanente exigem aceite explicito. */
  permanent?: boolean;
}

export type EncounterKind =
  | 'DIRECT_TRADE'
  | 'UNKNOWN_TRADE'
  | 'RESONANCE'
  | 'CONTAMINATION'
  | 'SHARED_PACT';

export interface EncounterSide {
  playerId: string;
  offeredItemId?: string;
  consent: boolean;
  /** Aceite explicito de consequencias permanentes. */
  acceptsPermanent?: boolean;
  pactId?: string;
}

export interface EncounterRequest {
  /** Sessao de proximidade emitida pelo servidor apos o handshake Bluetooth. */
  sessionId: string;
  kind: EncounterKind;
  a: EncounterSide;
  b: EncounterSide;
}

/** Prova de proximidade fisica. O dispositivo nunca decide sozinho (sec. 17). */
export interface ProximitySession {
  id: string;
  playerA: string;
  playerB: string;
  createdOnDay: number;
  expiresOnDay: number;
  consumed: boolean;
}
