/**
 * Perfil e linha de existencia (sec. 24/25).
 *
 * A tela mais importante do jogo nao responde "quao forte ele e", e sim "quem e
 * esse personagem". Estas funcoes produzem exatamente o que a UI precisa
 * mostrar - em texto, para provar que o dado existe antes de existir tela.
 */

import type { CharacterState } from '../model/types.ts';
import { characterCondition, computeCharacterAttributes } from '../model/character.ts';
import { itemDisplayName, visibleHistory } from '../model/item.ts';
import type { ContentRegistry } from '../engine/registry.ts';

export function renderProfile(character: CharacterState, registry: ContentRegistry): string {
  const attributes = computeCharacterAttributes(character, registry);
  const lines: string[] = [];

  lines.push(character.name.toUpperCase());
  lines.push('');
  lines.push(`CORPO: ${attributes.BODY.value}`);
  lines.push(`MENTE: ${attributes.MIND.value}`);
  lines.push(`ESSENCIA: ${attributes.ESSENCE.value}`);
  lines.push(`INSTABILIDADE: ${attributes.INSTABILITY.value}`);
  lines.push(`SORTE: ${attributes.LUCK.value}`);
  lines.push('');
  lines.push('CONDICAO:');
  lines.push(characterCondition(character, attributes));

  // A origem dos atributos e parte do perfil: dois Corpos 70 nao sao iguais.
  const origins = Object.entries(attributes.BODY.originShare)
    .filter(([source]) => source !== 'BASE')
    .map(([source, share]) => `${source} ${Math.round((share ?? 0) * 100)}%`);
  if (origins.length > 0) {
    lines.push('');
    lines.push('DE ONDE VEM O CORPO:');
    lines.push(origins.join(', '));
  }

  if (character.marks.length > 0) {
    lines.push('');
    lines.push('MARCAS:');
    for (const record of character.marks) {
      lines.push(`- ${registry.marks.get(record.id)?.name ?? record.id}`);
    }
  }

  if (character.mutations.length > 0) {
    lines.push('');
    lines.push('MUTACOES:');
    for (const record of character.mutations) {
      lines.push(`- ${registry.mutations.get(record.id)?.name ?? record.id}`);
    }
  }

  const activePacts = character.pacts.filter((pact) => pact.status !== 'BROKEN');
  if (activePacts.length > 0) {
    lines.push('');
    lines.push('PACTOS:');
    for (const record of activePacts) {
      const def = registry.pacts.get(record.id);
      lines.push(`- ${def?.name ?? record.id} (${def?.entity ?? 'desconhecido'})`);
    }
  }

  if (character.inventory.length > 0) {
    lines.push('');
    lines.push('RELIQUIAS:');
    for (const item of character.inventory) {
      lines.push(`- ${itemDisplayName(item, registry)}`);
    }
  }

  if (character.luck.patterns.length > 0) {
    lines.push('');
    lines.push('A SORTE SE COMPORTA ASSIM:');
    for (const pattern of character.luck.patterns) lines.push(`- ${pattern.id}`);
  }

  lines.push('');
  lines.push('DESCOBERTAS:');
  lines.push(`${character.knowledge.length} fenomenos, ${character.discoveredReactions.length} reacoes vistas`);

  return lines.join('\n');
}

export function renderTimeline(character: CharacterState, limit = 40): string {
  return character.timeline
    .slice(-limit)
    .map((entry) => `DIA ${entry.day}\n${entry.text}\n`)
    .join('\n');
}

/** Ficha de um item, do jeito que o jogador ve: sem as memorias ocultas. */
export function renderItem(character: CharacterState, instanceId: string, registry: ContentRegistry): string {
  const item = character.inventory.find((entry) => entry.instanceId === instanceId);
  if (!item) return 'Item nao encontrado.';
  const lines = [itemDisplayName(item, registry).toUpperCase(), ''];
  lines.push(`Proprietarios anteriores: ${item.previousOwners.length}`);
  lines.push('');
  lines.push('Eventos importantes:');
  for (const entry of visibleHistory(item)) lines.push(`- dia ${entry.day}: ${entry.text}`);
  const hidden = item.memory.filter((entry) => entry.hidden).length;
  if (hidden > 0) {
    lines.push('');
    lines.push('Ha coisas neste objeto que ele nao conta.');
  }
  return lines.join('\n');
}
