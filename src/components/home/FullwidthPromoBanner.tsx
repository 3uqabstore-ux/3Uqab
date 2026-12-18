"use client";

import React, { memo } from "react";
import Link from "next/link";
import { PromoBannersRecord } from "@/data/initialStoreSeed";
import { BannerBgImage } from "@/components/ui/BannerBgImage";

interface FullwidthPromoBannerProps {
  banner: PromoBannersRecord["homeFullwidth"];
  isReady?: boolean;
}

function FullwidthPromoBannerComponent({
  banner,
  isReady = true,
}: FullwidthPromoBannerProps) {
  return (
    <div className="banner-pinmap-wrapp rows-space-70">
      <div>
        <div className="banner">
          <div className="item-banner style21">
            <div
              className="inner"
              style={{
                position: "relative",
                overflow: "hidden",
                backgroundImage: "none",
                backgroundColor: "#efe9df",
              }}
            >
              <BannerBgImage
                src={banner.image}
                alt={banner.title || "3Uqab Royal Collection"}
                placeholderColor="#efe9df"
                ready={isReady}
              />
              <div className="banner-content container" style={{ position: "relative", zIndex: 1 }}>
                <div className="banner-content-inner">
                  <h4 className="app-subtitle">{banner.subtitle}</h4>
                  <h3 className="title">
                    {banner.title}
                    <br />
                    Sale <span>{banner.highlightText}</span> Off
                  </h3>
                  <div className="start-from">{banner.tagline}</div>
                  <Link
                    href={banner.link || "/shop"}
                    className="button btn-shop-now"
                  >
                    Shop now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const FullwidthPromoBanner = memo(FullwidthPromoBannerComponent);
