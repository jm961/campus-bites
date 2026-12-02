import { Heart } from 'lucide-react';

export default function FavoriteButton({ item, favorites }) {
  const saved = favorites.ids.has(item.id);

  return (
    <button
      className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-rule bg-paper text-brand hover:border-brand aria-pressed:border-brand"
      type="button"
      aria-label={`Favorite ${item.name}`}
      aria-pressed={saved}
      title={saved ? 'Remove from favorites' : 'Save to favorites'}
      onClick={() => favorites.toggle(item.id)}
    >
      <Heart size={19} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  );
}
