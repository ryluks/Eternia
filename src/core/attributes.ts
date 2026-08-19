/**
 * Calculo dos cinco atributos.
 *
 * Pilar 2: o valor final importa, mas a ORIGEM importa igualmente. Por isso o
 * calculo devolve, alem do numero, a participacao de cada fonte - e existem
 * condicoes que leem justamente essa participacao ('attrOrigin').
 */

import type {
  AttributeId,
  AttributeModifier,
  AttributeSheet,
  ComputedAttribute,
  ComputedAttributes,
  ModifierSource,
} from '../model/types.ts';
import { ATTRIBUTES } from '../model/types.ts';

/** Limites por atributo. Sorte e o unico que pode ser negativo (sec. 4). */
export const ATTRIBUTE_BOUNDS: Record<AttributeId, { min: number; max: number }> = {
  BODY: { min: 0, max: 200 },
  MIND: { min: 0, max: 200 },
  ESSENCE: { min: 0, max: 200 },
  INSTABILITY: { min: 0, max: 200 },
  LUCK: { min: -100, max: 100 },
};

export function createAttributeSheet(base: Partial<Record<AttributeId, number>> = {}): AttributeSheet {
  const sheet = {} as AttributeSheet;
  for (const id of ATTRIBUTES) {
    sheet[id] = { base: base[id] ?? 0, modifiers: [] };
  }
  return sheet;
}

export function clampAttribute(id: AttributeId, value: number): number {
  const bounds = ATTRIBUTE_BOUNDS[id];
  return Math.max(bounds.min, Math.min(bounds.max, Math.round(value)));
}

/**
 * Modificadores dinamicos: itens carregados, mutacoes, marcas e pactos nao
 * gravam modificadores no personagem - eles sao recalculados a cada avaliacao.
 * Assim, largar um item devolve o atributo sem precisar de limpeza manual, e a
 * ficha permanece consistente.
 */
export function computeAttributes(
  sheet: AttributeSheet,
  dynamic: readonly { attribute: AttributeId; modifier: AttributeModifier }[],
  currentDay: number,
): ComputedAttributes {
  const result = {} as ComputedAttributes;

  for (const id of ATTRIBUTES) {
    const state = sheet[id];
    const persistent = state.modifiers.filter(
      (mod) => mod.expiresOnDay === undefined || mod.expiresOnDay > currentDay,
    );
    const extra = dynamic.filter((entry) => entry.attribute === id).map((entry) => entry.modifier);
    const modifiers = [...persistent, ...extra];

    const raw = state.base + modifiers.reduce((sum, mod) => sum + mod.value, 0);
    const value = clampAttribute(id, raw);
    result[id] = {
      id,
      base: state.base,
      value,
      modifiers,
      originShare: computeOriginShare(state.base, modifiers),
    };
  }

  return result;
}

/**
 * Participacao de cada origem no total. Usa magnitudes absolutas para que
 * modificadores negativos tambem contem como "origem" - um Corpo reduzido por
 * uma mutacao ainda e um Corpo tocado por mutacao.
 */
export function computeOriginShare(
  base: number,
  modifiers: readonly AttributeModifier[],
): Partial<Record<ModifierSource, number>> {
  const magnitudes = new Map<ModifierSource, number>();
  magnitudes.set('BASE', Math.abs(base));
  for (const mod of modifiers) {
    magnitudes.set(mod.source, (magnitudes.get(mod.source) ?? 0) + Math.abs(mod.value));
  }
  const total = [...magnitudes.values()].reduce((sum, value) => sum + value, 0);
  const share: Partial<Record<ModifierSource, number>> = {};
  if (total === 0) return share;
  for (const [source, magnitude] of magnitudes) {
    if (magnitude > 0) share[source] = magnitude / total;
  }
  return share;
}

export function originShareOf(attribute: ComputedAttribute, source: ModifierSource): number {
  return attribute.originShare[source] ?? 0;
}

export function addPersistentModifier(
  sheet: AttributeSheet,
  attribute: AttributeId,
  modifier: AttributeModifier,
): void {
  sheet[attribute].modifiers.push(modifier);
}

export function adjustBase(sheet: AttributeSheet, attribute: AttributeId, delta: number): number {
  const next = clampAttribute(attribute, sheet[attribute].base + delta);
  sheet[attribute].base = next;
  return next;
}
