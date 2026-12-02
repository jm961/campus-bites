export const maxModifierGroups = 6;
export const maxModifierOptions = 8;
export const maxModifierSelections = maxModifierGroups * maxModifierOptions;
export const maxModifierSurchargeCents = 20_000;

export function modifierSelectionKey(modifiers = []) {
  return modifiers.map(({ groupId, optionId }) => `${groupId}.${optionId}`).sort().join(',');
}

export function snapshotModifiers(groups, modifiers = []) {
  const selections = new Map();
  for (const { groupId, optionId } of modifiers) {
    if (!selections.has(groupId)) selections.set(groupId, new Set());
    const options = selections.get(groupId);
    if (options.has(optionId)) return null;
    options.add(optionId);
  }

  const snapshot = [];
  for (const group of groups) {
    const selected = selections.get(group.id) ?? new Set();
    if (selected.size < group.minSelections || selected.size > group.maxSelections) return null;
    for (const option of group.options) {
      if (selected.delete(option.id)) {
        snapshot.push({ groupId: group.id, groupLabel: group.label, optionId: option.id, optionLabel: option.label, priceCents: option.priceCents });
      }
    }
    if (selected.size) return null;
    selections.delete(group.id);
  }

  return selections.size ? null : snapshot;
}
