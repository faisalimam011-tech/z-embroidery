import React, { useState } from 'react';
import { Image } from 'lucide-react';
import { getThumbUrl } from '../utils/supabaseStorage';

export default function DesignThumbnail({ src, alt = 'Design', className = '', onClick, fullSrc }) {
  // fullSrc overrides src for the full-size view (lightbox uses fullSrc; grid uses thumb).
  // If fullSrc is not provided, src is used for both.
  const thumbSrc = getThumbUrl(src);
  const [error, setError] = useState(false);
  const showPlaceholder = !src || error;

  if (showPlaceholder) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-0.5 bg-app-bg border border-app-border shrink-0 ${className}`}
        style={{ userSelect: 'none' }}
      >
        <Image className="w-4 h-4 text-t-muted" />
        <span className="text-[9px] text-t-muted font-medium leading-none">No Design</span>
      </div>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`relative group cursor-pointer overflow-hidden shrink-0 ${className}`}
      >
        <img
          src={thumbSrc}
          alt={alt}
          className="w-full h-full object-cover"
          onError={() => setError(true)}
          loading="lazy"
          draggable={false}
        />
        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
          <Image className="w-3.5 h-3.5 text-white drop-shadow" />
        </div>
      </button>
    );
  }

  return (
    <div className={`overflow-hidden shrink-0 ${className}`}>
      <img
        src={thumbSrc}
        alt={alt}
        className="w-full h-full object-cover"
        onError={() => setError(true)}
        loading="lazy"
        draggable={false}
      />
    </div>
  );
}
