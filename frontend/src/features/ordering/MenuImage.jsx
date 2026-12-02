import { Utensils } from 'lucide-react';

export default function MenuImage({ item, className, prioritizeImage = false }) {
  if (!item.imageKey) {
    return <div className={`${className} grid place-items-center text-brand`} aria-hidden="true"><Utensils size={32} /></div>;
  }

  return (
    <img
      className={className}
      src={`${import.meta.env.BASE_URL}images/${item.imageKey}.webp`}
      alt=""
      width="640"
      height="480"
      loading={prioritizeImage ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}
