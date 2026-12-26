"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { useShopStore } from "@/store/useShopStore";
import { useAdminStore } from "@/store/useAdminStore";
import { businessConfig, siteConfig, assetsConfig } from "@/config";
import {
  validateVoucherCode,
  calculateAppliedVoucherDiscount,
} from "@/lib/voucher";
import { maskVoucherCode } from "@/lib/inputMasks";

export default function CartClient() {
  const router = useRouter();
  const {
    cart,
    removeFromCart,
    updateQuantity,
    appliedVoucher,
    setAppliedVoucher,
  } = useShopStore();
  const vouchers = useAdminStore((s) => s.vouchers) || [];
  const products = useAdminStore((s) => s.products) || [];
  const settings = useAdminStore((s) => s.settings);

  const [coupon, setCoupon] = useState("");
  const [voucherNotice, setVoucherNotice] = useState<{
    type: "info" | "success";
    text: string;
  } | null>(null);

  const subtotal = cart.reduce(
    (sum, item) => sum + (item.price ?? item.product.price) * item.quantity,
    0
  );

  const voucherCalc = calculateAppliedVoucherDiscount({
    appliedVoucher,
    cart,
    products,
    vouchers,
    currency: settings.currency || "Rs",
  });

  const discountAmount = voucherCalc.discountAmount;
  const finalTotal = Math.max(0, subtotal - discountAmount);

  const handleApplyCoupon = (e: React.MouseEvent) => {
    e.preventDefault();
    const result = validateVoucherCode({
      rawCode: coupon,
      vouchers,
      cart,
      products,
      settings,
    });

    if (result.ok && result.voucher) {
      setAppliedVoucher(result.voucher);
      setVoucherNotice({ type: "success", text: result.message });
      toast.success(result.message);
    } else {
      setVoucherNotice({ type: "info", text: result.message });
      toast(result.message, { icon: "ℹ️" });
    }
  };

  return (
    <div className="site-content">
      <main className="site-main main-container no-sidebar">
        <div className="container">
          <Breadcrumb items={[{ label: "Shopping Cart" }]} />
          <div className="row">
            <div className="main-content-cart main-content col-sm-12">
              <h3 className="custom_blog_title">Shopping Cart</h3>
              <div className="page-main-content">
                <div className="shoppingcart-content">
                  {cart.length === 0 ? (
                    <div
                      style={{
                        textAlign: "center",
                        padding: "50px 20px",
                        border: "1px solid #eee",
                        marginBottom: "30px",
                      }}
                    >
                      <h4>Your shopping bag is currently empty.</h4>
                      <p style={{ margin: "15px 0 25px" }}>
                        Explore our signature {siteConfig.brand.name} {siteConfig.brand.productNoun}{" "}
                        collections.
                      </p>
                      <Link href="/shop" className="button">
                        {businessConfig.labels.emptyCartCta}
                      </Link>
                    </div>
                  ) : (
                    <form
                      className="cart-form"
                      onSubmit={(e) => e.preventDefault()}
                    >
                      <table className="shop_table">
                        <thead>
                          <tr>
                            <th className="product-remove"></th>
                            <th className="product-thumbnail"></th>
                            <th className="product-name">Product</th>
                            <th className="product-price">Price</th>
                            <th className="product-quantity">Quantity</th>
                            <th className="product-subtotal">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cart.map((item) => {
                            const unitPrice =
                              item.price ?? item.product.price;
                            return (
                              <tr
                                key={`${item.product.id}-${item.selectedSize}`}
                                className="cart_item"
                              >
                                <td className="product-remove">
                                  <a
                                    href="#remove"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      removeFromCart(
                                        item.product.id,
                                        item.selectedSize
                                      );
                                      toast.success(
                                        `${item.product.name} (${item.selectedSize}) removed from bag.`
                                      );
                                    }}
                                    className="remove"
                                  ></a>
                                </td>
                                <td className="product-thumbnail">
                                  <Link href={`/product/${item.product.slug}`}>
                                    <img
                                      src={
                                        item.product.cartThumb ||
                                        item.product.image ||
                                        assetsConfig.logo
                                      }
                                      alt={item.product.name}
                                      onError={(e) => {
                                        (e.currentTarget as HTMLImageElement).src = assetsConfig.logo;
                                      }}
                                      style={{ objectFit: "contain" }}
                                      className="attachment-shop_thumbnail size-shop_thumbnail wp-post-image"
                                    />
                                  </Link>
                                </td>
                                <td className="product-name" data-title="Product">
                                  <Link
                                    href={`/product/${item.product.slug}`}
                                    className="title"
                                  >
                                    {item.product.name}
                                  </Link>
                                  <span
                                    className="attributes-select attributes-size"
                                    style={{
                                      display: "block",
                                      color: "#888",
                                      fontSize: "12px",
                                      marginTop: "4px",
                                    }}
                                  >
                                    {businessConfig.variant.label}: {item.selectedSize}
                                  </span>
                                </td>
                                <td
                                  className="product-quantity"
                                  data-title="Quantity"
                                >
                                  <div className="quantity">
                                    <div className="control">
                                      <a
                                        className="btn-number qtyminus quantity-minus"
                                        href="#minus"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          updateQuantity(
                                            item.product.id,
                                            item.quantity - 1,
                                            item.selectedSize
                                          );
                                        }}
                                      >
                                        -
                                      </a>
                                      <input
                                        type="text"
                                        value={item.quantity}
                                        readOnly
                                        title="Qty"
                                        className="input-qty qty"
                                        size={4}
                                      />
                                      <a
                                        className="btn-number qtyplus quantity-plus"
                                        href="#plus"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          updateQuantity(
                                            item.product.id,
                                            item.quantity + 1,
                                            item.selectedSize
                                          );
                                        }}
                                      >
                                        +
                                      </a>
                                    </div>
                                  </div>
                                </td>
                                <td className="product-price" data-title="Price">
                                  <div
                                    style={{
                                      fontSize: "12px",
                                      color: "#888",
                                      marginBottom: "2px",
                                    }}
                                  >
                                    {settings.currency || "Rs"}{" "}
                                    {unitPrice.toLocaleString()} each
                                  </div>
                                  <span className="woocommerce-Price-amount amount">
                                    <span className="woocommerce-Price-currencySymbol">
                                      {settings.currency || "Rs"}{" "}
                                    </span>
                                    {(unitPrice * item.quantity).toLocaleString()}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                          <tr>
                            <td className="actions" colSpan={6}>
                              <div className="coupon">
                                <label className="coupon_code">
                                  Voucher Code:
                                </label>
                                <input
                                  type="text"
                                  value={coupon}
                                  onChange={(e) => {
                                    setCoupon(maskVoucherCode(e.target.value));
                                    if (voucherNotice) setVoucherNotice(null);
                                  }}
                                  className="input-text"
                                  placeholder="Enter voucher code"
                                />
                                <a
                                  href="#coupon"
                                  onClick={handleApplyCoupon}
                                  className="button"
                                ></a>
                              </div>
                              {(voucherCalc.infoMessage || (voucherNotice?.type === "info" && voucherNotice.text)) && (
                                <div
                                  role="status"
                                  style={{
                                    clear: "both",
                                    marginTop: "10px",
                                    padding: "9px 14px",
                                    borderRadius: "8px",
                                    fontSize: "12.5px",
                                    lineHeight: 1.45,
                                    display: "flex",
                                    alignItems: "flex-start",
                                    gap: "8px",
                                    textAlign: "left",
                                    background: "#fffbeb",
                                    border: "1px solid #fde68a",
                                    color: "#92400e",
                                  }}
                                >
                                  <i
                                    className="fa fa-info-circle"
                                    style={{ marginTop: "2px", flexShrink: 0 }}
                                    aria-hidden="true"
                                  />
                                  <span>{voucherCalc.infoMessage || voucherNotice?.text}</span>
                                </div>
                              )}
                              <div className="order-total" style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
                                {appliedVoucher && discountAmount > 0 && (
                                  <div
                                    role="status"
                                    style={{
                                      fontSize: "12.5px",
                                      color: "#166534",
                                      background: "#f0fdf4",
                                      border: "1px solid #bbf7d0",
                                      borderRadius: "8px",
                                      padding: "6px 10px",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "8px",
                                    }}
                                  >
                                    <i className="fa fa-check-circle" aria-hidden="true" />
                                    <span>
                                      Voucher &quot;{appliedVoucher.code}&quot; applied! You saved{" "}
                                      {settings.currency} {discountAmount.toLocaleString()}
                                      {appliedVoucher.discountType === "PERCENTAGE"
                                        ? ` (${appliedVoucher.discountValue}% off)`
                                        : ""}
                                      .
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAppliedVoucher(null);
                                        setVoucherNotice(null);
                                        toast.success("Voucher removed.");
                                      }}
                                      title="Remove voucher"
                                      aria-label="Remove voucher"
                                      style={{
                                        border: "none",
                                        background: "transparent",
                                        color: "#dc3545",
                                        fontWeight: 700,
                                        cursor: "pointer",
                                        padding: "0 2px",
                                        fontSize: "15px",
                                        lineHeight: 1,
                                      }}
                                    >
                                      ×
                                    </button>
                                  </div>
                                )}
                                <div>
                                  <span className="title">Total Price: </span>
                                  <span className="total-price">
                                    {settings.currency} {finalTotal.toFixed(0)}
                                  </span>
                                </div>
                              </div>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </form>
                  )}
                  <div className="control-cart">
                    <button
                      type="button"
                      onClick={() => router.push("/shop")}
                      className="button btn-continue-shopping"
                    >
                      Continue Shopping
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push("/checkout")}
                      className="button btn-cart-to-checkout"
                    >
                      Checkout
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
