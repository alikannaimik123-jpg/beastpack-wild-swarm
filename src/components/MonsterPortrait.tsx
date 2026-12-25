import React, { useMemo } from 'react';
import { renderMonsterPortraitDataUrl } from '../game/renderer';

const portraitCache = new Map<string, string>();

export const MonsterPortrait: React.FC<{
  defId: string;
  size?: number;
  className?: string;
  alt?: string;
}> = ({ defId, size = 96, className, alt }) => {
  const src = useMemo(() => {
    const key = `${defId}_${size}`;
    const hit = portraitCache.get(key);
    if (hit) return hit;
    const generated = renderMonsterPortraitDataUrl(defId, size);
    portraitCache.set(key, generated);
    return generated;
  }, [defId, size]);

  return <img src={src} alt={alt ?? defId} className={className} draggable={false} />;
};
