const modifierIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_MODIFIER_GROUPS = 6;
export const MAX_MODIFIER_OPTIONS = 8;

function isModifierId(value) {
  return typeof value === 'string' && value.length <= 64 && modifierIdPattern.test(value);
}

function selectionKey({ groupId, optionId }) {
  return `${groupId}.${optionId}`;
}

export function normalizeModifiers(value = []) {
  if (!Array.isArray(value) || value.length > MAX_MODIFIER_GROUPS * MAX_MODIFIER_OPTIONS) return null;
  const selections = new Map();
  for (const option of value) {
    if (!isModifierId(option?.groupId) || !isModifierId(option?.optionId)) return null;
    const { groupId, optionId } = option;
    const key = selectionKey({ groupId, optionId });
    if (selections.has(key)) return null;
    selections.set(key, { groupId, optionId });
  }
  return [...selections.keys()].sort().map((key) => selections.get(key));
}

export function modifierKey(modifiers) {
  return modifiers.map(selectionKey).join(',');
}

export function requiresCustomization(item) {
  return item.modifierGroups?.some(({ minSelections }) => minSelections > 0) ?? false;
}

export function configuredModifiers(item, modifiers) {
  let recognized = 0;
  const snapshot = [];
  for (const group of item.modifierGroups ?? []) {
    const choices = modifiers.filter(({ groupId }) => groupId === group.id);
    if (choices.length < group.minSelections || choices.length > group.maxSelections) return null;
    for (const { optionId } of choices) {
      const option = group.options.find(({ id }) => id === optionId);
      if (!option) return null;
      snapshot.push({ groupId: group.id, groupLabel: group.label, optionId, optionLabel: option.label, priceCents: option.priceCents });
      recognized += 1;
    }
  }
  return recognized === modifiers.length ? snapshot : null;
}
