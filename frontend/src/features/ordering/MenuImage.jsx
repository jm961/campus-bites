import { Utensils } from 'lucide-react';
import { useState } from 'react';

function DishPhoto({ imageKey, className, prioritizeImage }) {
  const [failed, setFailed] = useState(false);
  if (!imageKey || failed) {
    return (
      <span className={`${className} grid place-items-center text-brand`} data-photo-fallback="" aria-hidden="true">
        <Utensils className="size-1/2 max-h-8 max-w-8" />
      </span>
    );
  }

  return (
    <img
      className={className}
      src={`${import.meta.env.BASE_URL}images/${imageKey}.webp`}
      onError={() => setFailed(true)}
      alt=""
      width="640"
      height="480"
      loading={prioritizeImage ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}

export default function MenuImage({ item, className, prioritizeImage = false }) {
  const imageKey = item?.imageKey;
  return <DishPhoto key={imageKey} imageKey={imageKey} className={className} prioritizeImage={prioritizeImage} />;
}
