import { useState } from 'react';
import { IceCreamCone } from 'lucide-react';

interface Props {
  src: string | null;
  /** Side in pixels of the square it takes. */
  size?: number;
}

/** Decorative: the name is always written next to it. Falls back to an icon of the same size. */
export function PotImage({ src, size = 44 }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) {
    return (
      <span aria-hidden className="grid shrink-0 place-items-center rounded-xl bg-raised text-muted" style={{ width: size, height: size }}>
        <IceCreamCone style={{ width: size / 2, height: size / 2 }} />
      </span>
    );
  }
  return (
    <img src={src} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setFailed(src)}
      className="shrink-0 object-contain" style={{ width: size, height: size }} />
  );
}

/** Thumbnail of a cart line: two overlapped pots when it mixes flavors. */
export function LineThumb({ images, size = 44 }: { images: (string | null)[]; size?: number }) {
  if (images.length < 2) return <PotImage src={images[0] ?? null} size={size} />;
  const small = Math.round(size * 0.72);
  return (
    <span aria-hidden className="relative shrink-0" style={{ width: size, height: size }}>
      <span className="absolute top-0 left-0"><PotImage src={images[0]!} size={small} /></span>
      <span className="absolute right-0 bottom-0"><PotImage src={images[1]!} size={small} /></span>
    </span>
  );
}
