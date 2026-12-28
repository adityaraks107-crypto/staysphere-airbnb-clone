import { useEffect, useState } from 'react';
import { FALLBACK_IMAGE, buildImageSrcSet, optimizeImageUrl } from '../utils/imageUtils';
import './OptimizedImage.css';

export default function OptimizedImage({
  src,
  alt,
  width = 900,
  sizes = '(max-width: 540px) 100vw, (max-width: 820px) 50vw, (max-width: 1180px) 33vw, 25vw',
  priority = false,
  className = '',
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  const activeSrc = failed ? FALLBACK_IMAGE : optimizeImageUrl(src, { width });
  const srcSet = failed ? undefined : buildImageSrcSet(src);

  return (
    <img
      src={activeSrc}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : 'auto'}
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (!failed) {
          setFailed(true);
        }
        setLoaded(true);
      }}
      className={`opt-img ${loaded ? 'is-loaded' : 'is-loading'} ${className}`.trim()}
    />
  );
}
