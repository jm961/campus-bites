import { formatPrice } from '../../lib/format.js';

export default function ModifierList({ modifiers }) {
  if (!modifiers?.length) return null;

  return (
    <ul className="mt-1 grid gap-0.5 text-xs leading-normal text-muted" role="list">
      {modifiers.map(({ groupId, groupLabel, optionId, optionLabel, priceCents }) => (
        <li key={`${groupId}.${optionId}`}>
          {groupLabel} · {optionLabel}{priceCents > 0 ? ` (+${formatPrice(priceCents)})` : ''}
        </li>
      ))}
    </ul>
  );
}
