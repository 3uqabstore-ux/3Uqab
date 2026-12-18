"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useShopStore } from "@/store/useShopStore";
import { siteConfig } from "@/data/siteConfig";
import { assetsConfig } from "@/config";
import { businessConfig } from "@/config";
import {
  DEFAULT_PRODUCT_SIZE,
  getDefaultProductSize,
  getProductPriceForSize,
  getProductOldPriceForSize,
  getProductPhotoForSize,
} from "@/data/products";

export default function QuickViewModal() {
  const router = useRouter();
  const {
    quickViewProduct,
    closeQuickView,
    addToCart,
    toggleWishlist,
    wishlist,
  } = useShopStore();

  const [activeImage, setActiveImage] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>(DEFAULT_PRODUCT_SIZE);
  const [quantity, setQuantity] = useState<number>(1);
  const [isImgLoaded, setIsImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const isLogo =
    activeImage === assetsConfig.logo ||
    activeImage === "/assets/images/logo/3uqab-perfume-logo.png";
  const isLoadedOrComplete =
    isImgLoaded ||
    isLogo ||
    (typeof window !== "undefined" &&
      imgRef.current !== null &&
      imgRef.current.complete &&
      imgRef.current.naturalWidth > 0);

  useEffect(() => {
    if (isLogo) {
      setIsImgLoaded(true);
    } else if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsImgLoaded(true);
    } else {
      setIsImgLoaded(false);
    }
  }, [activeImage, isLogo]);

  useEffect(() => {
    if (quickViewProduct) {
      const initialSize = getDefaultProductSize(quickViewProduct);
      setSelectedSize(initialSize);
      setActiveImage(
        getProductPhotoForSize(quickViewProduct, initialSize) ||
          quickViewProduct.gallery[0] ||
          quickViewProduct.image ||
          assetsConfig.logo
      );
      setQuantity(1);
    }
  }, [quickViewProduct]);

  const thumbnails = useMemo(() => {
    if (!quickViewProduct) return [];
    const list: { url: string; size?: string; label?: string }[] = [];
    const seenUrls = new Set<string>();

    (quickViewProduct.sizes || []).forEach((sz) => {
      const url = getProductPhotoForSize(quickViewProduct, sz);
      list.push({ url, size: sz, label: `${sz} Bottle View` });
      if (url && url !== assetsConfig.logo && url !== "/assets/images/logo/3uqab-perfume-logo.png") {
        seenUrls.add(url);
      }
    });

    (quickViewProduct.gallery || []).forEach((url, idx) => {
      if (url && !seenUrls.has(url) && url !== assetsConfig.logo && url !== "/assets/images/logo/3uqab-perfume-logo.png") {
        seenUrls.add(url);
        list.push({ url, label: `View ${idx + 1}` });
      }
    });

    if (
      quickViewProduct.image &&
      !seenUrls.has(quickViewProduct.image) &&
      quickViewProduct.image !== assetsConfig.logo &&
      quickViewProduct.image !== "/assets/images/logo/3uqab-perfume-logo.png"
    ) {
      seenUrls.add(quickViewProduct.image);
      list.push({ url: quickViewProduct.image, label: "Cover" });
    }

    if (list.length === 0) {
      list.push({ url: assetsConfig.logo, label: "3Uqab Perfume" });
    }
    return list;
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const handleSelectSize = (sz: string) => {
    setSelectedSize(sz);
    const targetImg = getProductPhotoForSize(quickViewProduct, sz);
    setActiveImage(targetImg || assetsConfig.logo);
  };

  const handleSelectThumbnail = (thumb: { url: string; size?: string }) => {
    setActiveImage(thumb.url);
    if (thumb.size && quickViewProduct.sizes.includes(thumb.size)) {
      setSelectedSize(thumb.size);
    }
  };

  const isWishlisted = wishlist.includes(quickViewProduct.id);
  const isOutOfStock =
    quickViewProduct.inStock === false ||
    (typeof (quickViewProduct as unknown as { stockQuantity?: number })
      .stockQuantity === "number" &&
      (quickViewProduct as unknown as { stockQuantity: number })
        .stockQuantity <= 0);

  const currentPrice = getProductPriceForSize(quickViewProduct, selectedSize);
  const currentOldPrice = getProductOldPriceForSize(
    quickViewProduct,
    selectedSize
  );

  const handleAdd = () => {
    if (isOutOfStock) {
      toast.error(`${quickViewProduct.name} is currently out of stock.`);
      return;
    }
    addToCart(quickViewProduct, quantity, selectedSize, "");
    // toast.success(`${quickViewProduct.name} (${selectedSize}) added to bag!`);
    closeQuickView();
    router.push("/checkout");
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        overflowY: "auto",
      }}
      onClick={closeQuickView}
    >
      <div
        className="kt-popup-quickview"
        style={{
          position: "relative",
          background: "#fff",
          maxWidth: "860px",
          width: "100%",
          padding: "30px",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeQuickView}
          style={{
            position: "absolute",
            top: "14px",
            right: "16px",
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            border: "1px solid #e5e5e5",
            background: "#ffffff",
            color: "#222222",
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
            fontSize: "20px",
            lineHeight: 0,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            zIndex: 10,
            boxSizing: "border-box",
            padding: 0,
            transition: "all 0.2s ease",
          }}
          aria-label="Close Quick View"
        >
          ×
        </button>
        <div className="row">
          <div className="col-md-6 col-sm-12">
            <div className="details-thumb">
              <div
                style={{
                  width: "100%",
                  aspectRatio: "1 / 1",
                  maxHeight: "420px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "#ffffff",
                  marginBottom: "12px",
                  textAlign: "center",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                {/* 3Uqab Brand Logo Placeholder (Fades out when bottle photo loads) */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "24px",
                    background: "#ffffff",
                    opacity: isLoadedOrComplete ? 0 : 1,
                    transition: "opacity 0.35s ease-in-out",
                    pointerEvents: "none",
                    zIndex: 1,
                  }}
                >
                  <img
                    src={assetsConfig.logo}
                    alt="3Uqab Logo"
                    style={{
                      maxWidth: "60%",
                      maxHeight: "60%",
                      objectFit: "contain",
                      opacity: 0.85,
                    }}
                  />
                </div>
                <img
                  ref={imgRef}
                  src={activeImage || quickViewProduct.image || assetsConfig.logo}
                  alt={quickViewProduct.name}
                  onLoad={() => setIsImgLoaded(true)}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = assetsConfig.logo;
                    setIsImgLoaded(true);
                  }}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    opacity: isOutOfStock ? 0.88 : (isLoadedOrComplete ? 1 : 0),
                    transition: "opacity 0.35s ease-in-out",
                    position: "relative",
                    zIndex: 2,
                  }}
                />
                {isOutOfStock && (
                  <div className="product-soldout-overlay">
                    <span>Out of Stock</span>
                  </div>
                )}
              </div>
              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  justifyContent: "center",
                  overflowX: "auto",
                  paddingBottom: "4px",
                }}
              >
                {thumbnails.map((thumb, i) => {
                  const isCurrent = thumb.size ? selectedSize === thumb.size : activeImage === thumb.url;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSelectThumbnail(thumb)}
                      style={{
                        position: "relative",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        border: isCurrent
                          ? "2px solid var(--color-primary)"
                          : "1px solid #eee",
                        padding: "3px",
                        background: "#fff",
                        cursor: "pointer",
                        width: "68px",
                        borderRadius: "4px",
                        boxShadow: isCurrent
                          ? "0 2px 6px rgba(183,156,92,0.2)"
                          : "none",
                      }}
                      title={thumb.label || `Photo ${i + 1}`}
                    >
                      <img
                        src={thumb.url || assetsConfig.logo}
                        alt={`${quickViewProduct.name} ${i + 1}`}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = assetsConfig.logo;
                        }}
                        style={{
                          width: "100%",
                          height: "54px",
                          objectFit: "contain",
                          padding: "2px",
                          background: "#fafafa",
                          borderRadius: "2px",
                        }}
                      />
                      {thumb.size && (
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: isCurrent ? 700 : 500,
                            color: isCurrent ? "var(--color-primary)" : "#666",
                            marginTop: "2px",
                          }}
                        >
                          {thumb.size}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="col-md-6 col-sm-12">
            <div
              className="details-infor"
              style={{ width: "100%", paddingLeft: 0 }}
            >
              <h1 className="product-title">
                <Link
                  href={`/product/${quickViewProduct.slug}`}
                  onClick={closeQuickView}
                >
                  {quickViewProduct.name}
                </Link>
              </h1>
              <div className="stars-rating">
                <div className="star-rating">
                  <span className={`star-${quickViewProduct.rating}`}></span>
                </div>
                <div className="count-star">
                  ({quickViewProduct.reviewsCount})
                </div>
              </div>
              <div className="availability">
                Availability:{" "}
                <a href="#stock">
                  {quickViewProduct.inStock ? "In Stock" : "Out of Stock"}
                </a>
              </div>
              <div
                className="price"
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  flexWrap: "wrap",
                  gap: "8px",
                  margin: "12px 0",
                }}
              >
                {currentOldPrice && currentOldPrice > currentPrice && (
                  <del style={{ color: "#999", fontSize: "15px" }}>
                    {siteConfig.currency} {currentOldPrice.toLocaleString()}
                  </del>
                )}
                <ins
                  style={{
                    color: "var(--color-primary)",
                    fontWeight: 700,
                    fontSize: "24px",
                    textDecoration: "none",
                  }}
                >
                  {siteConfig.currency} {currentPrice.toLocaleString()}
                </ins>
                <span
                  style={{
                    fontSize: "13px",
                    color: "#666",
                    fontWeight: 500,
                  }}
                >
                  ({selectedSize} bottle)
                </span>
              </div>
              <div className="product-details-description">
                <ul>
                  {quickViewProduct.shortBullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
              <div className="variations">
                <div className="attribute attribute_size">
                  <div
                    className="size-text text-attribute"
                    style={{ marginBottom: "8px" }}
                  >
                    Select {businessConfig.variant.label}:{" "}
                    <span style={{ color: "var(--color-primary)", fontWeight: 700 }}>
                      {selectedSize}
                    </span>
                  </div>
                  <div
                    className="list-size list-item"
                    style={{
                      display: "flex",
                      gap: "8px",
                      flexWrap: "wrap",
                    }}
                  >
                    {quickViewProduct.sizes.map((sz) => {
                      const szPrice = getProductPriceForSize(
                        quickViewProduct,
                        sz
                      );
                      const isActive = selectedSize === sz;
                      return (
                        <a
                          key={sz}
                          href="#size"
                          onClick={(e) => {
                            e.preventDefault();
                            handleSelectSize(sz);
                          }}
                          className={isActive ? "active" : ""}
                          style={{
                            padding: "6px 12px",
                            height: "auto",
                            borderRadius: "4px",
                            fontWeight: 600,
                            display: "inline-flex",
                            flexDirection: "column",
                            alignItems: "center",
                            textAlign: "center",
                            lineHeight: "1.3",
                            border: isActive
                              ? "2px solid var(--color-primary)"
                              : "1px solid #ddd",
                            background: isActive ? "#faf7f2" : "#fff",
                            color: isActive ? "var(--color-primary)" : "#333",
                            cursor: "pointer",
                            transition: "all 0.2s ease",
                          }}
                        >
                          <span style={{ fontSize: "13px" }}>{sz}</span>
                          <span
                            style={{
                              fontSize: "10px",
                              opacity: 0.85,
                              fontWeight: 500,
                              marginTop: "2px",
                            }}
                          >
                            {siteConfig.currency} {szPrice.toLocaleString()}
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="group-button">
                <div
                  className={`yith-wcwl-add-to-wishlist ${
                    isWishlisted ? "active in-wishlist" : ""
                  }`}
                >
                  <div className="yith-wcwl-add-button">
                    <a
                      href="#wishlist"
                      className={isWishlisted ? "active in-wishlist" : ""}
                      onClick={(e) => {
                        e.preventDefault();
                        toggleWishlist(quickViewProduct.id);
                        toast.success(
                          isWishlisted
                            ? "Removed from wishlist"
                            : "Added to wishlist!"
                        );
                      }}
                    >
                      {isWishlisted ? "In Wishlist" : "Add to Wishlist"}
                    </a>
                  </div>
                </div>
                {!isOutOfStock && (
                  <div className="quantity">
                    <div className="control">
                      <button
                        type="button"
                        className="btn-number qtyminus quantity-minus"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      >
                        -
                      </button>
                      <input
                        type="text"
                        value={quantity}
                        readOnly
                        className="input-qty qty"
                        size={4}
                      />
                      <button
                        type="button"
                        className="btn-number qtyplus quantity-plus"
                        onClick={() => setQuantity((q) => q + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={isOutOfStock}
                  className="single_add_to_cart_button button"
                  style={isOutOfStock ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
                >
                  {isOutOfStock ? "Out of Stock" : "Add to Bag"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
