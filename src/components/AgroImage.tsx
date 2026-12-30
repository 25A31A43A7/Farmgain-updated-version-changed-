import { useState } from 'react';
import { Sprout } from 'lucide-react';

interface AgroImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function AgroImage({ src, alt, className = '' }: AgroImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#e8f0e9] text-[#2a5c39] ${className}`}
        aria-label={alt}
      >
        <Sprout className="w-8 h-8 opacity-60" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
