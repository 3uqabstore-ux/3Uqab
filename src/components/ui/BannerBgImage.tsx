"use client";

import React, { useState, useEffect, useRef } from "react";

interface BannerBgImageProps {
  src?: string;
  alt: string;
  placeholderColor?: string;
  priority?: boolean;
  ready?: boolean;
}

/**
 * Renders a solid luxury brand color background while the dynamic banner image
 * loads, then smoothly fades the image in without flashing any legacy static image.
 */
export function BannerBgImage({
  src,
  alt,
  placeholderColor = "#f3ede3",
  priority = false,
  ready = true,
}: BannerBgImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  const shouldRenderImg = Boolean(ready && src);

  useEffect(() => {
    if (!shouldRenderImg) {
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
  }, [src, shouldRenderImg]);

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
      {shouldRenderImg && (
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
