import React from 'react';

interface ImagePreviewProps {
  src: string;
  alt: string;
  maxWidth?: string;
  maxHeight?: string;
  className?: string;
  onError?: (e: React.SyntheticEvent<HTMLImageElement, Event>) => void;
}

export default function ImagePreview({
  src,
  alt,
  maxWidth = '200px',
  maxHeight = '200px',
  className = '',
  onError,
}: ImagePreviewProps) {
  return (
    <div className="mt-2 flex justify-center">
      <img
        src={src}
        alt={alt}
        className={`rounded border border-gray-300 object-contain ${className}`}
        style={{
          maxWidth,
          maxHeight,
          aspectRatio: 'auto',
        }}
        onError={onError}
      />
    </div>
  );
}
