import { createRng, type Rng } from '../src/core/rng.ts';
import { createCharacter } from '../src/model/character.ts';
import { createItemInstance } from '../src/model/item.ts';
import { createMvpRegistry } from '../src/content/index.ts';
import { createContext } from '../src/engine/context.ts';
import { createWorld } from '../src/engine/simulation.ts';
import type { AttributeId, CharacterState, TriggerInfo } from '../src/model/types.ts';
import type { ContentRegistry } from '../src/engine/registry.ts';

export const registry: ContentRegistry = createMvpRegistry();

export function makeCharacter(
  attributes: Partial<Record<AttributeId, number>> = {},
  id = 'p1',
): CharacterState {
  const character = createCharacter(id, id.toUpperCase());
  for (const [key, value] of Object.entries(attributes)) {
    character.attributes[key as AttributeId].base = value as number;
  }
  return character;
}

export function giveItem(character: CharacterState, rng: Rng, typeId: string, state?: string): string {
  const type = registry.items.get(typeId);
  if (!type) throw new Error(`item de teste inexistente: ${typeId}`);
  const instance = createItemInstance(rng, type, { ownerId: character.id, day: character.day, state });
  character.inventory.push(instance);
  return instance.instanceId;
}

export function makeContext(
  character: CharacterState,
  trigger: TriggerInfo = { kind: 'TICK' },
  options: { seed?: string; day?: number; itemInstanceId?: string } = {},
) {
  const world = createWorld('cidade_cinzenta');
  world.day = options.day ?? character.day;
  character.day = world.day;
  return createContext({
    character,
    world,
    registry,
    rng: createRng(options.seed ?? 'test'),
    trigger,
    item: options.itemInstanceId
      ? character.inventory.find((item) => item.instanceId === options.itemInstanceId)
      : undefined,
  });
}

export { createRng };
