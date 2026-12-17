import { BookOpen } from 'lucide-react';
import React, { useState } from 'react';

interface CourseCoverImageProps {
  src?: string;
  alt: string;
  code: string;
  className?: string;
}

export const CourseCoverImage: React.FC<CourseCoverImageProps> = ({
  src,
  alt,
  code,
  className = 'aspect-video w-full',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-[#0B1F3A] to-[#1E3A63] flex flex-col items-center justify-center text-white p-4 select-none`}
      >
        <BookOpen className="w-8 h-8 text-sky-300 mb-2" />
        <span className="font-mono text-xs tracking-wider text-sky-100">{code}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover bg-slate-100`}
    />
  );
};
