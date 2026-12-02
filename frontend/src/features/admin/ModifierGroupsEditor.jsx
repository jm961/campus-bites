import { MAX_MODIFIER_GROUPS, MAX_MODIFIER_OPTIONS } from '../../lib/modifiers.js';

const field = 'grid min-w-0 gap-1.5 text-sm font-bold';
const input = 'min-h-11 w-full rounded-lg border border-rule bg-white px-3 py-2 text-ink';

function newOption() {
  return { id: `option-${crypto.randomUUID()}`, label: '', priceCents: 0 };
}

function newGroup() {
  return { id: `group-${crypto.randomUUID()}`, label: '', minSelections: 0, maxSelections: 1, options: [newOption()] };
}

export default function ModifierGroupsEditor({ groups, onChange }) {
  function editGroup(id, update) {
    onChange(groups.map((group) => group.id === id ? update(group) : group));
  }

  function editOption(groupId, optionId, update) {
    editGroup(groupId, (group) => ({
      ...group,
      options: group.options.map((option) => option.id === optionId ? { ...option, ...update } : option),
    }));
  }

  function removeOption(groupId, optionId) {
    editGroup(groupId, (group) => {
      const options = group.options.filter(({ id }) => id !== optionId);
      const maxSelections = Math.min(group.maxSelections, options.length);
      return { ...group, options, maxSelections, minSelections: Math.min(group.minSelections, maxSelections) };
    });
  }

  return (
    <section className="grid min-w-0 gap-3 border-t border-rule pt-4" aria-labelledby="modifier-editor-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="modifier-editor-heading" className="font-heading text-3xl font-bold">Dish options</h2>
        <button className="text-link min-h-11 disabled:opacity-50" type="button" disabled={groups.length >= MAX_MODIFIER_GROUPS}
          onClick={() => onChange([...groups, newGroup()])}>Add option group</button>
      </div>
      {!groups.length && <p className="text-sm text-muted">Add a group for a choice such as sauce or extras.</p>}
      {groups.map((group, index) => (
        <fieldset className="grid min-w-0 gap-3 rounded-lg border border-rule bg-paper p-3" key={group.id}>
          <legend className="px-1 font-heading text-xl font-bold">{group.label || `Option group ${index + 1}`}</legend>
          <label className={field}>
            Group name
            <input className={input} required maxLength={70} value={group.label}
              onChange={(event) => editGroup(group.id, (current) => ({ ...current, label: event.target.value }))} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={field}>
              Minimum selections
              <select className={input} value={group.minSelections} onChange={(event) => editGroup(group.id, (current) => ({ ...current, minSelections: Number(event.target.value) }))}>
                {Array.from({ length: group.maxSelections + 1 }, (_, value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className={field}>
              Maximum selections
              <select className={input} value={group.maxSelections} onChange={(event) => {
                const maxSelections = Number(event.target.value);
                editGroup(group.id, (current) => ({ ...current, maxSelections, minSelections: Math.min(current.minSelections, maxSelections) }));
              }}>
                {group.options.map(({ id }, optionIndex) => <option key={id}>{optionIndex + 1}</option>)}
              </select>
            </label>
          </div>
          {group.options.map((option) => (
            <div className="grid min-w-0 items-end gap-x-3 gap-y-1 border-t border-rule pt-2 sm:grid-cols-[minmax(0,1fr)_minmax(8rem,0.65fr)_auto]" key={option.id}>
              <label className={field}>
                Option name
                <input className={input} required maxLength={70} value={option.label}
                  onChange={(event) => editOption(group.id, option.id, { label: event.target.value })} />
              </label>
              <label className={field}>
                Add-on price (USD)
                <input className={input} type="number" inputMode="decimal" min="0" max="200" step="0.01" required
                  defaultValue={(option.priceCents / 100).toFixed(2)} onChange={(event) => editOption(group.id, option.id, { priceCents: Math.round(Number(event.target.value) * 100) })} />
              </label>
              <button className="text-link min-h-11 disabled:opacity-50" type="button" disabled={group.options.length === 1}
                aria-label={`Remove ${option.label || 'option'}`} onClick={() => removeOption(group.id, option.id)}>Remove option</button>
            </div>
          ))}
          <div className="flex flex-wrap gap-x-4">
            <button className="text-link min-h-11 disabled:opacity-50" type="button" disabled={group.options.length >= MAX_MODIFIER_OPTIONS}
              onClick={() => editGroup(group.id, (current) => ({ ...current, options: [...current.options, newOption()] }))}>Add option</button>
            <button className="text-link min-h-11" type="button" aria-label={`Remove ${group.label || 'option group'}`}
              onClick={() => onChange(groups.filter(({ id }) => id !== group.id))}>Remove group</button>
          </div>
        </fieldset>
      ))}
    </section>
  );
}
