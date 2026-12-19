"use client";

import React, { useState, useEffect, useRef } from "react";

interface BannerBgImageProps {
  src?: string;
  /** Optional local static image to show immediately by default until a different dynamic `src` finishes loading. */
  fallbackSrc?: string;
  alt: string;
  placeholderColor?: string;
  priority?: boolean;
  ready?: boolean;
}

/**
 * Renders either a solid luxury brand color or an immediate local static image (`fallbackSrc`)
 * as the base layer, and smoothly fades in the dynamic `src` image only after it has fully loaded.
 */
export function BannerBgImage({
  src,
  fallbackSrc,
  alt,
  placeholderColor = "#f3ede3",
  priority = false,
  ready = true,
}: BannerBgImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  const hasDistinctDynamicSrc = Boolean(
    ready && src && (!fallbackSrc || src !== fallbackSrc)
  );

  useEffect(() => {
    if (!hasDistinctDynamicSrc) {
      setLoaded(false);
      return;
    }
    if (
      imgRef.current &&
      imgRef.current.complete &&
      imgRef.current.naturalWidth > 0
    ) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src, hasDistinctDynamicSrc]);

  return (
    <>
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: placeholderColor,
          zIndex: 0,
          pointerEvents: "none",
        }}
      />
      {fallbackSrc && (
        <img
          src={fallbackSrc}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center",
            zIndex: 0,
            pointerEvents: "none",
          }}
        />
      )}
      {hasDistinctDynamicSrc && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(false)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center",
            zIndex: 0,
            opacity: loaded ? 1 : 0,
            transition: "opacity 0.45s ease-in-out",
            pointerEvents: "none",
          }}
        />
      )}
    </>
  );
}
