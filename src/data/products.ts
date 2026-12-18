import { businessConfig, assetsConfig } from "@/config";

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewsCount: number;
  isNew?: boolean;
  isWeeklyFeatured?: boolean;
  image: string;
  blackCardImage?: string;
  orderThumb?: string;
  cartThumb?: string;
  gallery: string[];
  sku: string;
  inStock: boolean;
  shortBullets: string[];
  description: string[];
  notes?: {
    top: string;
    heart: string;
    base: string;
  };
  specifications?: Record<string, string>;
  sizes: string[];
  defaultSize?: string;
  bottleFinishes?: { label: string; className: string }[];
  sizePrices?: Record<string, number>;
  sizeOldPrices?: Record<string, number>;
  sizeImages?: Record<string, string>;
}

export const DEFAULT_VARIANTS = businessConfig.variant.options;
export const BOTTLE_SIZES = DEFAULT_VARIANTS;
export const DEFAULT_PRODUCT_SIZE = "50ml";

export function getDefaultProductSize(
  product?: Pick<Product, "sizes" | "defaultSize">
): string {
  if (product?.defaultSize && product.sizes?.includes(product.defaultSize)) {
    return product.defaultSize;
  }
  if (product?.sizes && product.sizes.length > 0) {
    if (product.sizes.includes(DEFAULT_PRODUCT_SIZE)) {
      return DEFAULT_PRODUCT_SIZE;
    }
    return product.sizes[0];
  }
  return DEFAULT_PRODUCT_SIZE;
}

export const DEFAULT_SIZE_PRICES: Record<string, number> = {
  "15ml": 600,
  "30ml": 1200,
  "50ml": 2000,
  "100ml": 4000,
};

export const DEFAULT_SIZE_OLD_PRICES: Record<string, number> = {
  "15ml": 750,
  "30ml": 1500,
  "50ml": 2500,
  "100ml": 5000,
};

export function getProductPriceForSize(product: Product, size?: string): number {
  if (size && product.sizePrices && product.sizePrices[size] !== undefined) {
    return product.sizePrices[size];
  }
  if (size && DEFAULT_SIZE_PRICES[size] !== undefined) {
    return DEFAULT_SIZE_PRICES[size];
  }
  return product.price || 600;
}

export function getProductOldPriceForSize(
  product: Product,
  size?: string
): number | undefined {
  const sellingPrice = getProductPriceForSize(product, size);

  // If product has explicitly configured sizeOldPrices (from admin), always respect it
  if (product.sizeOldPrices !== undefined) {
    if (size && product.sizeOldPrices[size] !== undefined) {
      const val = Number(product.sizeOldPrices[size]);
      return val > 0 && val > sellingPrice ? val : undefined;
    }
    return undefined;
  }

  // Legacy fallback for older products without sizeOldPrices configured:
  // Only return default strike-through price if it is genuinely higher than selling price
  if (
    size &&
    DEFAULT_SIZE_OLD_PRICES[size] !== undefined &&
    DEFAULT_SIZE_OLD_PRICES[size] > sellingPrice
  ) {
    return DEFAULT_SIZE_OLD_PRICES[size];
  }
  if (product.oldPrice && product.oldPrice > sellingPrice) {
    return product.oldPrice;
  }
  return undefined;
}

export function getProductPhotoForSize(
  product?: Product,
  size?: string
): string {
  const fallback = "/assets/images/logo/3uqab-perfume-logo.png";
  if (!product) return fallback;

  if (size) {
    if (product.sizeImages && product.sizeImages[size]) {
      return product.sizeImages[size];
    }
    // If product has dedicated sizeImages map configured, don't fall back to another bottle's image
    if (product.sizeImages && Object.keys(product.sizeImages).length > 0) {
      return fallback;
    }
    // Legacy products gallery support
    if (product.sizes && product.gallery && product.gallery.length > 0) {
      const sizeIdx = product.sizes.indexOf(size);
      if (sizeIdx !== -1 && product.gallery[sizeIdx]) {
        return product.gallery[sizeIdx];
      }
    }
    return fallback;
  }

  const defSize = getDefaultProductSize(product);
  if (product.sizeImages && product.sizeImages[defSize]) {
    return product.sizeImages[defSize];
  }
  return product.image || product.gallery?.[0] || fallback;
}
