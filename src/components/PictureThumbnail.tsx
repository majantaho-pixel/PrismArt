import React, { useEffect, useRef, useState } from 'react';
import { getCgiSpecById, getCgiSceneThumbnail } from '@/src/data/threeSceneRenderer';
import { BuiltInPicture } from '@/src/types/coloring';

interface PictureThumbnailProps {
  picture: BuiltInPicture;
  filledRegions?: Record<string, string>;
  previewColored?: boolean;
  className?: string;
}

export const PictureThumbnail: React.FC<PictureThumbnailProps> = ({
  picture,
  className = '',
}) => {
  const [cgiThumbUrl, setCgiThumbUrl] = useState<string>('');
  const [isVisible, setIsVisible] = useState<boolean>(picture.kind !== 'cgi3d');
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (picture.kind !== 'cgi3d') return;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '280px' },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [picture.kind]);

  useEffect(() => {
    if (picture.kind !== 'cgi3d' || !picture.sceneId || !isVisible) return;
    let active = true;
    getCgiSceneThumbnail(picture.sceneId).then((url) => {
      if (active && url) setCgiThumbUrl(url);
    });
    return () => {
      active = false;
    };
  }, [picture.kind, picture.sceneId, isVisible]);

  if (picture.kind === 'hd3d' && picture.imageUrl) {
    return (
      <img
        src={picture.imageUrl}
        alt={picture.title}
        loading="lazy"
        className={`w-full h-full object-cover ${className}`}
        referrerPolicy="no-referrer"
      />
    );
  }

  if (picture.kind === 'cgi3d' && picture.sceneId) {
    const spec = getCgiSpecById(picture.sceneId);
    if (cgiThumbUrl) {
      return (
        <img
          src={cgiThumbUrl}
          alt={picture.title}
          className={`w-full h-full object-cover ${className}`}
          referrerPolicy="no-referrer"
        />
      );
    }
    return (
      <div
        ref={hostRef}
        className={`w-full h-full animate-pulse ${className}`}
        style={{
          background: spec
            ? `linear-gradient(160deg, ${spec.skyTop}, ${spec.skyMid}, ${spec.primaryColor})`
            : '#E2E8F0',
        }}
        aria-label={picture.title}
      />
    );
  }

  return null;
};
