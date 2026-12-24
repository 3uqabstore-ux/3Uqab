import { VoucherItem, AdminProduct, StoreSettingsRecord } from "@/data/initialStoreSeed";
import { AppliedVoucher, CartItem } from "@/store/useShopStore";
import { businessConfig } from "@/config";

export type VoucherValidationStatus =
  | "applied"
  | "empty"
  | "invalid"
  | "inactive"
  | "expired"
  | "product_mismatch"
  | "min_order";

export interface VoucherValidationResult {
  ok: boolean;
  status: VoucherValidationStatus;
  message: string;
  voucher?: AppliedVoucher;
  discountAmount: number;
}

export interface VoucherDiscountSummary {
  discountAmount: number;
  eligibleSubtotal: number;
  isApplicable: boolean;
  infoMessage?: string;
}

export function isVoucherExpired(expiresAt?: string): boolean {
  if (!expiresAt) return false;
  const trimmed = expiresAt.trim();
  if (!trimmed) return false;
  // Compare YYYY-MM-DD against local today's date (voucher remains valid through the end of expiresAt day)
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const todayStr = `${yyyy}-${mm}-${dd}`;
  return trimmed < todayStr;
}

function getEligibleCartItems(
  cart: CartItem[],
  applicableProductIds?: string[]
): CartItem[] {
  if (!applicableProductIds || applicableProductIds.length === 0) {
    return cart;
  }
  return cart.filter(
    (item) =>
      applicableProductIds.includes(item.product.id) ||
      applicableProductIds.includes(item.product.slug)
  );
}

function formatProductList(
  productIds: string[],
  products: AdminProduct[]
): string {
  const names = productIds
    .map((id) => products.find((p) => p.id === id)?.name)
    .filter((n): n is string => Boolean(n));
  if (names.length === 0) return "selected promotional items";
  if (names.length <= 3) return names.join(", ");
  return `${names.slice(0, 3).join(", ")} +${names.length - 3} more`;
}

/**
 * Validates a voucher code against the current cart, store vouchers, expiry date,
 * product restrictions, and minimum order amount, returning clear user-facing info messages.
 */
export function validateVoucherCode(params: {
  rawCode: string;
  vouchers: VoucherItem[];
  cart: CartItem[];
  products: AdminProduct[];
  settings: StoreSettingsRecord;
}): VoucherValidationResult {
  const { rawCode, vouchers, cart, products, settings } = params;
  const cleanCode = rawCode.trim().toUpperCase();
  const currency = settings.currency || "Rs";

  if (!cleanCode) {
    return {
      ok: false,
      status: "empty",
      message: "Please enter a voucher code to apply.",
      discountAmount: 0,
    };
  }

  const cartSubtotal = cart.reduce(
    (sum, item) => sum + (item.price ?? item.product.price) * item.quantity,
    0
  );

  // 1. Find voucher regardless of active/expired status so we can give an exact reason
  const found = vouchers.find(
    (v) => v.code.trim().toUpperCase() === cleanCode
  );

  if (found) {
    if (found.isActive === false) {
      return {
        ok: false,
        status: "inactive",
        message: `Voucher "${found.code}" is currently inactive and cannot be used right now.`,
        discountAmount: 0,
      };
    }

    if (isVoucherExpired(found.expiresAt)) {
      return {
        ok: false,
        status: "expired",
        message: `Voucher "${found.code}" expired on ${found.expiresAt} and is no longer valid.`,
        discountAmount: 0,
      };
    }

    const restrictedIds =
      found.applicableProductIds && found.applicableProductIds.length > 0
        ? found.applicableProductIds
        : undefined;

    const eligibleItems = getEligibleCartItems(cart, restrictedIds);
    const eligibleSubtotal = eligibleItems.reduce(
      (sum, item) => sum + (item.price ?? item.product.price) * item.quantity,
      0
    );

    if (restrictedIds && eligibleItems.length === 0) {
      const eligibleNames = formatProductList(restrictedIds, products);
      return {
        ok: false,
        status: "product_mismatch",
        message: `Voucher "${found.code}" is only valid for: ${eligibleNames}. It cannot be applied to the items currently in your bag.`,
        discountAmount: 0,
      };
    }

    const subtotalForMinCheck = restrictedIds ? eligibleSubtotal : cartSubtotal;
    if (found.minOrderAmount > 0 && subtotalForMinCheck < found.minOrderAmount) {
      return {
        ok: false,
        status: "min_order",
        message: restrictedIds
          ? `A minimum of ${currency} ${found.minOrderAmount.toLocaleString()} on eligible items is required to use "${found.code}".`
          : `Minimum order of ${currency} ${found.minOrderAmount.toLocaleString()} is required to use voucher "${found.code}".`,
        discountAmount: 0,
      };
    }

    const discountAmount =
      found.discountType === "PERCENTAGE"
        ? Math.round((eligibleSubtotal * found.discountValue) / 100)
        : Math.min(eligibleSubtotal, found.discountValue);

    const applied: AppliedVoucher = {
      code: found.code,
      discountType: found.discountType,
      discountValue: found.discountValue,
      minOrderAmount: found.minOrderAmount,
      applicableProductIds: restrictedIds,
      expiresAt: found.expiresAt,
    };

    const hasIneligibleItems =
      restrictedIds && eligibleItems.length < cart.length;
    const eligibleItemNames = eligibleItems
      .map((i) => i.product.name)
      .filter((v, idx, arr) => arr.indexOf(v) === idx)
      .join(", ");

    const message = hasIneligibleItems
      ? `Voucher "${found.code}" applied to eligible item(s) only (${eligibleItemNames}) — you saved ${currency} ${discountAmount.toLocaleString()}!`
      : `Voucher "${found.code}" applied! You saved ${currency} ${discountAmount.toLocaleString()} (${
          found.discountType === "PERCENTAGE"
            ? `${found.discountValue}% off`
            : `${currency} ${found.discountValue.toLocaleString()} off`
        }).`;

    return {
      ok: true,
      status: "applied",
      message,
      voucher: applied,
      discountAmount,
    };
  }

  // 2. Fallback to store-wide default promo code if configured
  const defaultCode = (
    settings.promoCode || businessConfig.promo.defaultCode
  ).toUpperCase();
  if (
    cleanCode === defaultCode ||
    businessConfig.promo.aliasCodes.includes(cleanCode)
  ) {
    const percent = businessConfig.promo.defaultDiscountPercent;
    const discountAmount = Math.round((cartSubtotal * percent) / 100);
    return {
      ok: true,
      status: "applied",
      message: `Promo code "${cleanCode}" applied! ${percent}% off (${currency} ${discountAmount.toLocaleString()} saved).`,
      voucher: {
        code: cleanCode,
        discountType: "PERCENTAGE",
        discountValue: percent,
      },
      discountAmount,
    };
  }

  // 3. Unknown / Invalid voucher code
  return {
    ok: false,
    status: "invalid",
    message: `Voucher code "${cleanCode}" is not valid. Please check the code and try again.`,
    discountAmount: 0,
  };
}

/**
 * Dynamically calculates the live discount for an already-applied voucher
 * whenever cart items or quantities change.
 */
export function calculateAppliedVoucherDiscount(params: {
  appliedVoucher: AppliedVoucher | null;
  cart: CartItem[];
  products: AdminProduct[];
  currency?: string;
}): VoucherDiscountSummary {
  const { appliedVoucher, cart, products, currency = "Rs" } = params;
  if (!appliedVoucher) {
    return { discountAmount: 0, eligibleSubtotal: 0, isApplicable: false };
  }

  if (isVoucherExpired(appliedVoucher.expiresAt)) {
    return {
      discountAmount: 0,
      eligibleSubtotal: 0,
      isApplicable: false,
      infoMessage: `Voucher "${appliedVoucher.code}" expired on ${appliedVoucher.expiresAt}.`,
    };
  }

  const restrictedIds =
    appliedVoucher.applicableProductIds &&
    appliedVoucher.applicableProductIds.length > 0
      ? appliedVoucher.applicableProductIds
      : undefined;

  const eligibleItems = getEligibleCartItems(cart, restrictedIds);
  const eligibleSubtotal = eligibleItems.reduce(
    (sum, item) => sum + (item.price ?? item.product.price) * item.quantity,
    0
  );

  if (restrictedIds && eligibleItems.length === 0) {
    const eligibleNames = formatProductList(restrictedIds, products);
    return {
      discountAmount: 0,
      eligibleSubtotal: 0,
      isApplicable: false,
      infoMessage: `Voucher "${appliedVoucher.code}" only applies to: ${eligibleNames}. Add an eligible item to receive this discount.`,
    };
  }

  if (
    appliedVoucher.minOrderAmount &&
    appliedVoucher.minOrderAmount > 0 &&
    eligibleSubtotal < appliedVoucher.minOrderAmount
  ) {
    return {
      discountAmount: 0,
      eligibleSubtotal,
      isApplicable: false,
      infoMessage: `Add ${currency} ${(appliedVoucher.minOrderAmount - eligibleSubtotal).toLocaleString()} more${
        restrictedIds ? " of eligible items" : ""
      } to activate voucher "${appliedVoucher.code}".`,
    };
  }

  const discountAmount =
    appliedVoucher.discountType === "PERCENTAGE"
      ? Math.round((eligibleSubtotal * appliedVoucher.discountValue) / 100)
      : Math.min(eligibleSubtotal, appliedVoucher.discountValue);

  return {
    discountAmount,
    eligibleSubtotal,
    isApplicable: discountAmount > 0,
  };
}
