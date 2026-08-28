/**
 * Cliente do jogo: DOM puro, um arquivo, sem framework.
 *
 * A tela mais importante nao e a de acao, e a de perfil (sec. 24): ela precisa
 * responder "quem e esse personagem", e nao "quao forte ele e".
 */

import { ATTRIBUTES, type AttributeId, type CharacterState, type ItemInstance } from '../model/types.ts';
import { characterCondition, computeCharacterAttributes } from '../model/character.ts';
import { itemDisplayName, itemTags, visibleHistory } from '../model/item.ts';
import { GameSession, SAVE_KEY, type ChoiceOption, type LogDay } from './session.ts';
import {
  ATTRIBUTE_LABEL,
  LUCK_PATTERN_LABEL,
  describeCondition,
  describeEffect,
  sourceLabel,
  tagLabel,
  timeLabel,
  weatherLabel,
} from './describe.ts';

type Tab = 'cidade' | 'voce' | 'coisas' | 'historia';

let session: GameSession;
let tab: Tab = 'cidade';
const openHistories = new Set<string>();
/** Resultado da ultima acao, mostrado em destaque ate o jogador seguir. */
let lastResult: string[] | null = null;
/** Escolha em resolucao: segura a tela por um instante antes do desfecho. */
let resolving: ChoiceOption | null = null;

// --- utilitarios de DOM ----------------------------------------------------

function el(tag: string, className?: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const node = document.createElement('button');
  node.className = className;
  node.textContent = label;
  node.addEventListener('click', onClick);
  return node;
}

function section(title: string): HTMLElement {
  const node = el('h3', 'section-title', title);
  return node;
}

// --- persistencia ----------------------------------------------------------

function save(): void {
  try {
    localStorage.setItem(SAVE_KEY, session.toJSON());
  } catch {
    /* modo privado ou armazenamento cheio: o jogo continua, so nao lembra */
  }
}

function load(): GameSession {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const restored = GameSession.fromJSON(raw);
      if (restored) return restored;
    }
  } catch {
    /* ignora e comeca de novo */
  }
  return new GameSession();
}

// --- HUD -------------------------------------------------------------------

function renderHud(): void {
  const { character, world } = session.state;
  const attributes = computeCharacterAttributes(character, session.registry);
  const hud = document.getElementById('hud');
  if (!hud) return;
  hud.textContent = '';
  hud.append(
    el('span', 'hud-day', `Dia ${world.day}`),
    el('span', 'hud-sep', '·'),
    el('span', 'hud-cond', characterCondition(character, attributes)),
    el('span', 'hud-sep', '·'),
    el('span', 'hud-env', `${timeLabel(world.timeOfDay)}, ${weatherLabel(world.weather)}`),
  );

  const actions = el('span', 'hud-actions');
  for (let i = 0; i < 2; i += 1) {
    actions.append(el('i', i < session.actionsLeft ? 'pip on' : 'pip'));
  }
  actions.append(el('span', 'hud-actions-label', session.actionsLeft > 0 ? 'ações hoje' : 'dia acabado'));
  hud.append(el('span', 'hud-sep', '·'), actions);
  hud.append(el('span', 'hud-sep', '·'), el('span', 'hud-frag', `${session.fragments} frag`));
}

// --- tela: cidade ----------------------------------------------------------

function renderOffers(root: HTMLElement): void {
  const { character } = session.state;
  for (const offer of character.pendingOffers) {
    const def = session.registry.pacts.get(offer.pactId);
    if (!def) continue;

    const card = el('article', 'offer');
    card.append(el('div', 'offer-who', def.entity));
    card.append(el('h3', 'offer-name', def.name));
    card.append(el('p', 'offer-text', def.description));

    const terms = el('dl', 'terms');
    const benefit = def.benefit.map((entry) => `${entry.value >= 0 ? '+' : ''}${entry.value} ${ATTRIBUTE_LABEL[entry.attribute]}`).join(', ');
    const cost = def.cost.map((entry) => describeEffect(entry, session.registry)).filter(Boolean).join(', ');
    const condition = def.condition.map((entry) => describeCondition(entry, session.registry)).join(' e ');

    for (const [term, value] of [
      ['Da', benefit || 'nada que você consiga medir'],
      ['Cobra', cost || 'alguma coisa, mais tarde'],
      ['Exige', condition || 'nada'],
    ] as const) {
      terms.append(el('dt', undefined, term), el('dd', undefined, value));
    }
    card.append(terms);
    card.append(el('p', 'offer-warn', 'Pacto é permanente: pode evoluir ou se romper, mas não se desfaz.'));

    const actions = el('div', 'row');
    actions.append(
      button('Aceitar', 'btn btn-primary', () => {
        session.acceptOffer(offer.pactId);
        save();
        render();
      }),
      button('Recusar', 'btn', () => {
        session.declineOffer(offer.pactId);
        save();
        render();
      }),
    );
    card.append(actions);
    root.append(card);
  }
}

function renderLogDay(entry: LogDay): HTMLElement {
  const block = el('article', 'day');
  block.append(el('div', 'day-head', `Dia ${entry.day} — ${timeLabel(entry.timeOfDay)}, ${weatherLabel(entry.weather)}`));
  for (const line of entry.lines) block.append(el('p', 'day-line', line));
  if (entry.lines.length === 0) block.append(el('p', 'day-line dim', 'Nada aconteceu.'));
  return block;
}

const RISK_KEY = (risk: number): 'baixo' | 'medio' | 'alto' =>
  risk < 0.25 ? 'baixo' : risk < 0.6 ? 'medio' : 'alto';
const RISK_TEXT: Record<'baixo' | 'medio' | 'alto', string> = {
  baixo: 'risco baixo',
  medio: 'risco médio',
  alto: 'risco alto',
};

function hintChips(hints: readonly { valence: string; text: string }[]): HTMLElement {
  const box = el('div', 'hints');
  for (const hint of hints) {
    box.append(el('span', `hint hint-${hint.valence.toLowerCase()}`, hint.text));
  }
  return box;
}

/** O gancho do lugar e o que da para fazer com ele. */
function renderEvent(root: HTMLElement): void {
  const pending = session.pending;
  if (!pending) return;

  const card = el('article', 'event');
  card.append(el('p', 'event-intro', pending.intro));

  if (resolving) {
    const waiting = el('div', 'resolving');
    waiting.append(el('div', 'resolving-label', `Você ${resolving.label.toLowerCase()}...`));
    waiting.append(hintChips(resolving.hints));
    card.append(waiting);
    root.append(card);
    return;
  }

  root.append(card);
  const choices = session.choices();
  for (const choice of choices) {
    const option = el('div', 'choice');
    const head = el('div', 'choice-head');
    head.append(
      button(choice.label, 'btn btn-choice', () => {
        resolving = choice;
        render();
        const reveal = (): void => {
          const lines = session.act(choice.id);
          resolving = null;
          lastResult = lines.length > 0 ? lines : ['Nada aconteceu.'];
          save();
          render();
        };
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (reduced) reveal();
        else window.setTimeout(reveal, 850);
      }),
    );
    const riskKey = RISK_KEY(choice.risk);
    head.append(el('span', `risk risk-${riskKey}`, RISK_TEXT[riskKey]));
    option.append(head);
    if (choice.detail) option.append(el('p', 'choice-detail', choice.detail));
    option.append(hintChips(choice.hints));
    root.append(option);
  }

  if (session.canPushLuck()) {
    const push = el('div', 'push');
    push.append(el('p', 'push-label', 'Você pode gastar um fragmento e empurrar a sua Sorte por hoje. As possibilidades mudam.'));
    const row = el('div', 'row');
    row.append(
      button('Empurrar para a sorte', 'btn btn-small', () => {
        session.pushLuck('SORTE');
        save();
        render();
      }),
      button('Empurrar para o avesso', 'btn btn-small btn-quiet', () => {
        session.pushLuck('AVESSO');
        save();
        render();
      }),
    );
    push.append(row);
    root.append(push);
  }

  const away = el('div', 'row');
  away.append(
    button('Dar meia-volta', 'btn btn-small btn-quiet', () => {
      session.walkAway();
      save();
      render();
    }),
  );
  root.append(away);
}

/** Para onde ir hoje. */
function renderMap(root: HTMLElement): void {
  const visited = session.visitedToday();
  root.append(el('p', 'prompt', session.actionsLeft > 0 ? 'Para onde você vai?' : 'O dia acabou.'));

  if (session.actionsLeft > 0) {
    const grid = el('div', 'places');
    for (const place of session.locations()) {
      const card = el('button', 'place');
      card.append(el('span', 'place-name', place.name));
      if (place.hint) card.append(el('span', 'place-hint', place.hint));
      if (visited.includes(place.id)) card.append(el('span', 'place-mark', 'você esteve aqui hoje'));
      card.addEventListener('click', () => {
        const result = session.visit(place.id);
        if (!result.found) lastResult = [result.intro];
        save();
        render();
        window.scrollTo({ top: 0 });
      });
      grid.append(card);
    }
    root.append(grid);
  }

  const night = el('div', 'act');
  night.append(
    button(session.actionsLeft > 0 ? 'Encerrar o dia' : 'Dormir', 'btn btn-big', () => {
      const lines = session.sleep();
      lastResult = lines.length > 0 ? lines : ['A noite passou sem nada.'];
      save();
      render();
      window.scrollTo({ top: 0 });
    }),
  );
  night.append(
    el(
      'p',
      'act-hint',
      session.actionsLeft > 0
        ? 'Dormir agora joga fora o que sobrou do dia.'
        : 'Pactos cobram, coisas mudam de estado, e amanhã o clima é outro.',
    ),
  );
  root.append(night);
}

function renderCidade(root: HTMLElement): void {
  renderOffers(root);

  if (lastResult) {
    const block = el('article', 'result');
    for (const line of lastResult) block.append(el('p', 'day-line', line));
    const actions = el('div', 'row');
    actions.append(
      button('Continuar', 'btn btn-primary', () => {
        lastResult = null;
        render();
      }),
    );
    block.append(actions);
    root.append(block);
  } else if (session.pending) {
    renderEvent(root);
  } else {
    renderMap(root);
  }

  if (session.state.ground.length > 0) {
    root.append(section('Deixado por aqui'));
    const list = el('div', 'stack');
    for (const item of session.state.ground) {
      const card = el('article', 'item item-ground');
      card.append(el('h4', 'item-name', itemDisplayName(item, session.registry)));
      card.append(el('p', 'item-meta', `no chão há ${item.counters.daysAbandoned} dia(s)`));
      const actions = el('div', 'row');
      actions.append(
        button('Pegar de volta', 'btn btn-small', () => {
          session.pickUpItem(item.instanceId);
          save();
          render();
        }),
      );
      card.append(actions);
      list.append(card);
    }
    root.append(list);
  }

  root.append(section('O que aconteceu'));
  const log = el('div', 'stack');
  for (const entry of [...session.state.log].reverse()) log.append(renderLogDay(entry));
  root.append(log);
}

// --- tela: voce ------------------------------------------------------------

function attributeRow(character: CharacterState, id: AttributeId): HTMLElement {
  const attributes = computeCharacterAttributes(character, session.registry);
  const attribute = attributes[id];
  const row = el('div', `attr attr-${id.toLowerCase()}`);

  row.append(el('span', 'attr-name', ATTRIBUTE_LABEL[id]));

  const track = el('span', 'attr-track');
  const fill = el('i');
  if (id === 'LUCK') {
    const width = (Math.min(100, Math.abs(attribute.value)) / 100) * 50;
    fill.style.width = `${width}%`;
    fill.style.left = attribute.value < 0 ? `${50 - width}%` : '50%';
    track.classList.add('centered');
  } else {
    fill.style.width = `${Math.min(100, (attribute.value / 120) * 100)}%`;
    fill.style.left = '0';
  }
  track.append(fill);
  row.append(track);
  row.append(el('span', 'attr-value', String(attribute.value)));

  const origins = Object.entries(attribute.originShare)
    .filter(([source, share]) => source !== 'BASE' && (share ?? 0) >= 0.08)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 3)
    .map(([source, share]) => `${sourceLabel(source)} ${Math.round((share ?? 0) * 100)}%`);
  if (origins.length > 0) row.append(el('span', 'attr-origin', origins.join(' · ')));

  return row;
}

function listSection(root: HTMLElement, title: string, entries: { name: string; text?: string }[], emptyText: string): void {
  root.append(section(title));
  if (entries.length === 0) {
    root.append(el('p', 'empty', emptyText));
    return;
  }
  const list = el('div', 'stack');
  for (const entry of entries) {
    const card = el('article', 'trait');
    card.append(el('h4', 'trait-name', entry.name));
    if (entry.text) card.append(el('p', 'trait-text', entry.text));
    list.append(card);
  }
  root.append(list);
}

function renderVocê(root: HTMLElement): void {
  const { character } = session.state;
  const attributes = computeCharacterAttributes(character, session.registry);

  const sheet = el('section', 'sheet');
  sheet.append(el('div', 'sheet-cond', characterCondition(character, attributes)));
  for (const id of ATTRIBUTES) sheet.append(attributeRow(character, id));
  root.append(sheet);

  listSection(
    root,
    'Marcas',
    character.marks.map((record) => {
      const def = session.registry.marks.get(record.id);
      return { name: def?.name ?? record.id, text: def?.description };
    }),
    'Ainda não aconteceu nada com você que merecesse ficar.',
  );

  listSection(
    root,
    'Mutações',
    character.mutations.map((record) => {
      const def = session.registry.mutations.get(record.id);
      return { name: def?.name ?? record.id, text: def?.visual ?? def?.description };
    }),
    'Seu corpo ainda é só o seu corpo.',
  );

  listSection(
    root,
    'Pactos',
    character.pacts
      .filter((record) => record.status !== 'BROKEN')
      .map((record) => {
        const def = session.registry.pacts.get(record.id);
        return { name: def?.name ?? record.id, text: def ? `${def.entity} — ${def.description}` : undefined };
      }),
    'Você não deve nada a ninguém.',
  );

  listSection(
    root,
    'A sua Sorte',
    character.luck.patterns.map((pattern) => {
      const label = LUCK_PATTERN_LABEL[pattern.id];
      return { name: label?.name ?? pattern.id, text: label?.text };
    }),
    'A sua Sorte ainda se comporta como a de qualquer um.',
  );

  listSection(
    root,
    'Descobertas',
    character.knowledge.map((record) => ({
      name: session.registry.knowledge.get(record.id)?.text ?? record.id,
      text: record.certainty === 'RUMOR' ? 'você ouviu falar' : undefined,
    })),
    'Você ainda não entendeu nada deste lugar.',
  );

  if (character.seenClues.length > 0) {
    root.append(section('Coisas que você notou'));
    const list = el('div', 'stack');
    for (const clue of character.seenClues.slice(-8).reverse()) list.append(el('p', 'clue', clue));
    root.append(list);
  }
}

// --- tela: coisas ----------------------------------------------------------

function renderItem(item: ItemInstance): HTMLElement {
  const state = session.registry.itemState(item.typeId, item.state);
  const card = el('article', 'item');
  card.append(el('h4', 'item-name', itemDisplayName(item, session.registry)));
  if (state?.description) card.append(el('p', 'item-text', state.description));

  const tags = el('div', 'tags');
  for (const tag of itemTags(item, session.registry)) tags.append(el('span', 'tag', tagLabel(tag)));
  card.append(tags);

  for (const grant of state?.grants ?? []) {
    card.append(
      el(
        'p',
        'item-grant',
        `${grant.value >= 0 ? '+' : ''}${grant.value} ${ATTRIBUTE_LABEL[grant.attribute]} — ${grant.note ?? ''}`.trim(),
      ),
    );
  }

  const actions = el('div', 'row');
  const used = session.usedTodayIds().includes(item.instanceId);
  const use = button(used ? 'Já mexeu hoje' : 'Usar', 'btn btn-small', () => {
    session.useItem(item.instanceId);
    save();
    render();
  });
  use.disabled = used;
  actions.append(use);
  actions.append(
    button('Largar', 'btn btn-small btn-quiet', () => {
      session.dropItem(item.instanceId);
      save();
      render();
    }),
  );
  const open = openHistories.has(item.instanceId);
  actions.append(
    button(open ? 'Fechar histórico' : 'Histórico', 'btn btn-small btn-quiet', () => {
      if (open) openHistories.delete(item.instanceId);
      else openHistories.add(item.instanceId);
      render();
    }),
  );
  card.append(actions);

  if (open) {
    const history = el('div', 'history');
    if (item.previousOwners.length > 0) {
      history.append(el('p', 'history-line dim', `Ja pertenceu a mais ${item.previousOwners.length} pessoa(s).`));
    }
    for (const entry of visibleHistory(item)) {
      history.append(el('p', 'history-line', `Dia ${entry.day} — ${entry.text}`));
    }
    if (item.memory.some((entry) => entry.hidden)) {
      history.append(el('p', 'history-line dim', 'Há coisas neste objeto que ele não conta.'));
    }
    card.append(history);
  }

  return card;
}

function renderCoisas(root: HTMLElement): void {
  const { character } = session.state;
  if (character.inventory.length === 0) {
    root.append(el('p', 'empty', 'Você não está carregando nada. A cidade tem coisas.'));
    return;
  }
  const list = el('div', 'stack');
  for (const item of character.inventory) list.append(renderItem(item));
  root.append(list);
}

// --- tela: historia --------------------------------------------------------

function renderHistoria(root: HTMLElement): void {
  const { character } = session.state;
  root.append(el('p', 'empty', `Linha de existência de ${character.name.toLowerCase()}, do dia 1 até hoje.`));
  const list = el('div', 'timeline');
  for (const entry of character.timeline) {
    const row = el('div', 'timeline-row');
    row.append(el('span', 'timeline-day', `Dia ${entry.day}`));
    row.append(el('span', 'timeline-text', entry.text));
    list.append(row);
  }
  root.append(list);

  const stats = el('div', 'stats');
  const counters = character.counters;
  for (const [label, value] of [
    ['Explorações', counters.explorations ?? 0],
    ['Coisas encontradas', counters.itemsFound ?? 0],
    ['Transformações', counters.transformations ?? 0],
    ['Mortes', counters.deaths ?? 0],
    ['Reações vistas', character.discoveredReactions.length],
    ['Descobertas', character.knowledge.length],
  ] as const) {
    const cell = el('div', 'stat');
    cell.append(el('span', 'stat-value', String(value)), el('span', 'stat-label', label));
    stats.append(cell);
  }
  root.append(stats);

  const danger = el('div', 'danger');
  danger.append(
    button('Recomeçar do dia 1', 'btn btn-small btn-quiet', () => {
      if (!window.confirm('Recomeçar apaga este personagem para sempre. Continuar?')) return;
      session = new GameSession(undefined, session.registry);
      openHistories.clear();
      lastResult = null;
      resolving = null;
      save();
      tab = 'cidade';
      render();
    }),
  );
  danger.append(el('p', 'act-hint', 'O jogo salva sozinho neste aparelho.'));
  root.append(danger);
}

// --- render ----------------------------------------------------------------

function render(): void {
  renderHud();

  const screen = document.getElementById('screen');
  if (!screen) return;
  screen.textContent = '';
  const root = el('div', 'screen-inner');

  if (tab === 'cidade') renderCidade(root);
  else if (tab === 'voce') renderVocê(root);
  else if (tab === 'coisas') renderCoisas(root);
  else renderHistoria(root);

  screen.append(root);

  for (const node of document.querySelectorAll<HTMLButtonElement>('#tabs button')) {
    node.classList.toggle('active', node.dataset.tab === tab);
  }
}

function start(): void {
  session = load();
  save();

  for (const node of document.querySelectorAll<HTMLButtonElement>('#tabs button')) {
    node.addEventListener('click', () => {
      tab = (node.dataset.tab as Tab) ?? 'cidade';
      render();
      window.scrollTo({ top: 0 });
    });
  }

  render();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
