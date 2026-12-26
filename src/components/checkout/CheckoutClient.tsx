"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Breadcrumb from "@/components/ui/Breadcrumb";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { useShopStore } from "@/store/useShopStore";
import { useAdminStore } from "@/store/useAdminStore";
import { siteConfig } from "@/data/siteConfig";
import { assetsConfig } from "@/config";
import { OrderRecord } from "@/data/initialStoreSeed";
import { businessConfig } from "@/config";
import pakistanLocations from "@/data/pakistanLocations.json";
import {
  validateVoucherCode,
  calculateAppliedVoucherDiscount,
} from "@/lib/voucher";
import {
  NAME_REGEX,
  EMAIL_REGEX,
  PAKISTAN_PHONE_REGEX,
  ADDRESS_REGEX,
  maskName,
  maskEmail,
  maskPakistanPhone,
  maskVoucherCode,
  maskAddress,
} from "@/lib/inputMasks";

interface ShippingFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  state: string;
  city: string;
  address: string;
  adminNotes: string;
}

export default function CheckoutClient() {
  const {
    cart,
    clearCart,
    updateQuantity,
    removeFromCart,
    appliedVoucher,
    setAppliedVoucher,
  } = useShopStore();
  const settings = useAdminStore((s) => s.settings);
  const vouchers = useAdminStore((s) => s.vouchers) || [];
  const products = useAdminStore((s) => s.products) || [];
  const createOrderOnServer = useAdminStore((s) => s.createOrderOnServer);

  const [step, setStep] = useState<"shipping" | "completed">("shipping");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cod">("cod");
  const [couponInput, setCouponInput] = useState("");
  const [voucherNotice, setVoucherNotice] = useState<{
    type: "info" | "success";
    text: string;
  } | null>(null);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ShippingFormValues>({
    mode: "onBlur",
    defaultValues: {
      state: "Sindh",
      city: "Karachi",
    },
  });

  const selectedProvince = watch("state");
  const selectedCity = watch("city");
  const provinceNames = pakistanLocations.provinces.map((p) => p.name);
  const availableCities =
    pakistanLocations.provinces.find((p) => p.name === selectedProvince)
      ?.cities || pakistanLocations.provinces[0].cities;

  const totalPrice = cart.reduce(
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
  const finalTotal = Math.max(0, totalPrice - discountAmount);

  const handleApplyCoupon = () => {
    const result = validateVoucherCode({
      rawCode: couponInput,
      vouchers,
      cart,
      products,
      settings,
    });

    if (result.ok && result.voucher) {
      setAppliedVoucher(result.voucher);
      setCouponInput("");
      setVoucherNotice({ type: "success", text: result.message });
      toast.success(result.message);
    } else {
      setVoucherNotice({ type: "info", text: result.message });
      toast(result.message, { icon: "ℹ️" });
    }
  };

  const onSubmitOrder = async (data: ShippingFormValues) => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    const itemsPayload = cart.map((item) => ({
      productId: item.product.id,
      productSlug: item.product.slug,
      productName: item.product.name,
      sku: item.product.sku,
      variantSize: item.selectedSize,
      variantFinish: item.selectedFinish || "Standard",
      unitPrice: item.price ?? item.product.price,
      quantity: item.quantity,
      image: item.product.orderThumb || item.product.image,
    }));

    const voucherNote =
      appliedVoucher && discountAmount > 0
        ? `[Promo: ${appliedVoucher.code} (-${settings.currency} ${discountAmount})]`
        : "";
    const combinedNotes = [data.adminNotes?.trim(), voucherNote]
      .filter(Boolean)
      .join(" | ");

    const orderRecord = await createOrderOnServer({
      firstName: data.firstName || "Guest",
      lastName: data.lastName || "Customer",
      email: data.email || siteConfig.contact.email,
      phone: data.phone || "+92 300 0000000",
      whatsapp: data.phone || "",
      state: data.state || "Sindh",
      city: data.city || "Karachi",
      address: data.address || "",
      adminNotes: combinedNotes,
      items: itemsPayload,
      subtotal: totalPrice,
      shippingCost: 0,
      discountAmount,
      totalAmount: finalTotal,
      paymentMethod: paymentMethod === "card" ? "CARD" : "COD",
    });

    setPlacedOrder(orderRecord);
    clearCart();
    setIsSubmitting(false);
    setStep("completed");
    toast.success(`Your ${siteConfig.name} order has been placed!`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const renderOrderSummary = () => (
    <div className="row-col-2 row-col">
      <div className="your-order">
        <h3 className="title-form">Your Order</h3>
        <ul className="list-product-order">
          {cart.map((item) => (
            <li
              key={`${item.product.id}-${item.selectedSize}`}
              className="product-item-order"
            >
              <div className="product-thumb">
                <Link href={`/product/${item.product.slug}`}>
                  <img
                    src={item.product.orderThumb || item.product.image || assetsConfig.logo}
                    alt={item.product.name}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = assetsConfig.logo;
                    }}
                    style={{ objectFit: "contain" }}
                  />
                </Link>
              </div>
              <div className="product-order-inner" style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "8px",
                  }}
                >
                  <h5 className="product-name" style={{ margin: 0 }}>
                    <Link href={`/product/${item.product.slug}`}>
                      {item.product.name}
                    </Link>
                  </h5>
                  <button
                    type="button"
                    onClick={() => {
                      removeFromCart(item.product.id, item.selectedSize);
                      toast.success(`Removed "${item.product.name}" from your order.`);
                    }}
                    title="Remove item"
                    aria-label={`Remove ${item.product.name} (${item.selectedSize})`}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#9ca3af",
                      cursor: "pointer",
                      padding: "2px 4px",
                      fontSize: "14px",
                      lineHeight: 1,
                      flexShrink: 0,
                      transition: "color 0.15s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = "#dc2626";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = "#9ca3af";
                    }}
                  >
                    <i className="fa fa-trash-o" aria-hidden="true"></i>
                  </button>
                </div>
                <span
                  className="attributes-select attributes-size"
                  style={{ display: "block", color: "#888", fontSize: "12px", marginTop: "2px" }}
                >
                  Size: {item.selectedSize}
                </span>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginTop: "6px",
                  }}
                >
                  <div className="price" style={{ margin: 0 }}>
                    {settings.currency}{" "}
                    {(item.price ?? item.product.price).toLocaleString()}
                  </div>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      border: "1px solid #e5e7eb",
                      borderRadius: "20px",
                      background: "#ffffff",
                      overflow: "hidden",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (item.quantity > 1) {
                          updateQuantity(
                            item.product.id,
                            item.quantity - 1,
                            item.selectedSize
                          );
                        }
                      }}
                      disabled={item.quantity <= 1}
                      aria-label={`Decrease quantity of ${item.product.name}`}
                      style={{
                        width: "26px",
                        height: "26px",
                        border: "none",
                        background: "transparent",
                        color: item.quantity <= 1 ? "#d1d5db" : "#374151",
                        cursor: item.quantity <= 1 ? "not-allowed" : "pointer",
                        fontSize: "14px",
                        fontWeight: 600,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 0,
                      }}
                    >
                      −
                    </button>
                    <span
                      style={{
                        minWidth: "24px",
                        textAlign: "center",
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#111827",
                      }}
                    >
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(
                          item.product.id,
                          item.quantity + 1,
                          item.selectedSize
                        )
                      }
                      aria-label={`Increase quantity of ${item.product.name}`}
                      style={{
                        width: "26px",
                        height: "26px",
                        border: "none",
                        background: "transparent",
                        color: "#374151",
                        cursor: "pointer",
                        fontSize: "14px",
                        fontWeight: 600,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 0,
                      }}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
              <div className="product-line-total">
                {settings.currency}{" "}
                {(
                  (item.price ?? item.product.price) * item.quantity
                ).toLocaleString()}
              </div>
            </li>
          ))}
        </ul>
        {/* Promo / Voucher Box */}
        <div
          style={{
            marginTop: "12px",
            marginBottom: "14px",
            paddingBottom: "14px",
            borderBottom: "1px solid #eeeeee",
          }}
        >
          {appliedVoucher && discountAmount > 0 ? (
            <div
              role="status"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "10px",
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "10px",
                padding: "9px 12px",
                fontSize: "12.5px",
                lineHeight: 1.45,
                color: "#166534",
              }}
            >
              <span style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                <i
                  className="fa fa-check-circle"
                  style={{ marginTop: "2px", flexShrink: 0 }}
                  aria-hidden="true"
                />
                <span>
                  Voucher &quot;{appliedVoucher.code}&quot; applied! You saved{" "}
                  {settings.currency} {discountAmount.toLocaleString()}
                  {appliedVoucher.discountType === "PERCENTAGE"
                    ? ` (${appliedVoucher.discountValue}% off)`
                    : ""}
                  .
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setAppliedVoucher(null);
                  setVoucherNotice(null);
                  toast.success("Voucher removed.");
                }}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#dc3545",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontSize: "16px",
                  lineHeight: 1,
                  padding: "0 2px",
                  flexShrink: 0,
                }}
                title="Remove voucher"
                aria-label="Remove voucher"
              >
                ×
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                gap: "8px",
                alignItems: "center",
                width: "100%",
              }}
            >
              <input
                type="text"
                value={couponInput}
                onChange={(e) => {
                  setCouponInput(maskVoucherCode(e.target.value));
                  if (voucherNotice) setVoucherNotice(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleApplyCoupon();
                  }
                }}
                placeholder="Enter voucher code"
                className="input-text"
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: "42px",
                  borderRadius: "30px",
                  padding: "0 16px",
                  fontSize: "13px",
                  border: "1px solid #eeeeee",
                  marginBottom: 0,
                  backgroundColor: "#ffffff",
                }}
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                style={{
                  height: "42px",
                  borderRadius: "30px",
                  padding: "0 20px",
                  fontSize: "12px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  backgroundColor: "var(--color-primary)",
                  color: "#ffffff",
                  border: "none",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  margin: 0,
                }}
              >
                Apply
              </button>
            </div>
          )}
          {(voucherCalc.infoMessage || (voucherNotice?.type === "info" && voucherNotice.text)) && (
            <div
              role="status"
              style={{
                marginTop: "10px",
                padding: "9px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                lineHeight: 1.45,
                display: "flex",
                alignItems: "flex-start",
                gap: "8px",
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
        </div>

        {discountAmount > 0 && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "13px",
              color: "#666666",
              marginBottom: "6px",
            }}
          >
            <span>Subtotal:</span>
            <span>
              {settings.currency} {totalPrice.toLocaleString()}
            </span>
          </div>
        )}
        {discountAmount > 0 && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "13px",
              color: "#28a745",
              marginBottom: "8px",
            }}
          >
            <span>Discount ({appliedVoucher?.code}):</span>
            <span>
              - {settings.currency} {discountAmount.toLocaleString()}
            </span>
          </div>
        )}

        <div className="order-total">
          <span className="title">Total Price:</span>
          <span className="total-price">
            {settings.currency} {finalTotal.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );

  const storeWhatsappLink = placedOrder
    ? `https://wa.me/${siteConfig.whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
      `Assalam o Alaikum ${siteConfig.name}! I just placed Order #${placedOrder.orderNumber} for ${settings.currency} ${placedOrder.totalAmount} (${placedOrder.paymentMethod}). Please confirm my delivery.`
    )}`
    : "#";

  return (
    <div className="main-content main-content-checkout">
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <Breadcrumb items={[{ label: "Checkout" }]} />
          </div>
        </div>
        <h3 className="custom_blog_title">Checkout</h3>
        <div className="checkout-wrapp">
          {step === "shipping" && (
            <form
              onSubmit={handleSubmit(onSubmitOrder, () => {
                toast.error("Please fix the highlighted fields before placing your order.");
              })}
              noValidate
              className="shipping-address-form-wrapp"
            >
              <div className="shipping-address-form checkout-form">
                <div className="row-col-1 row-col">
                  <div className="shipping-address">
                    <h3 className="title-form">Shipping & Contact Details</h3>
                    <p className="form-row form-row-first">
                      <label className="text">First name *</label>
                      <input
                        {...register("firstName", {
                          required: "First name is required",
                          pattern: {
                            value: NAME_REGEX,
                            message: "Enter a valid first name (letters only, min 2 chars)",
                          },
                          onChange: (e) => {
                            const masked = maskName(e.target.value);
                            e.target.value = masked;
                            setValue("firstName", masked, { shouldValidate: true });
                          },
                        })}
                        title="first"
                        type="text"
                        placeholder="e.g. Ali"
                        className="input-text"
                        style={errors.firstName ? { borderColor: "#dc2626" } : undefined}
                      />
                      {errors.firstName && (
                        <span style={{ display: "block", color: "#dc2626", fontSize: "11.5px", marginTop: "4px" }}>
                          {errors.firstName.message}
                        </span>
                      )}
                    </p>
                    <p className="form-row form-row-last">
                      <label className="text">Last name *</label>
                      <input
                        {...register("lastName", {
                          required: "Last name is required",
                          pattern: {
                            value: NAME_REGEX,
                            message: "Enter a valid last name (letters only, min 2 chars)",
                          },
                          onChange: (e) => {
                            const masked = maskName(e.target.value);
                            e.target.value = masked;
                            setValue("lastName", masked, { shouldValidate: true });
                          },
                        })}
                        title="last"
                        type="text"
                        placeholder="e.g. Khan"
                        className="input-text"
                        style={errors.lastName ? { borderColor: "#dc2626" } : undefined}
                      />
                      {errors.lastName && (
                        <span style={{ display: "block", color: "#dc2626", fontSize: "11.5px", marginTop: "4px" }}>
                          {errors.lastName.message}
                        </span>
                      )}
                    </p>
                    <p className="form-row form-row-first">
                      <label className="text">Email Address *</label>
                      <input
                        {...register("email", {
                          required: "Email address is required",
                          pattern: {
                            value: EMAIL_REGEX,
                            message: "Enter a valid email address (e.g. name@example.com)",
                          },
                          onChange: (e) => {
                            const masked = maskEmail(e.target.value);
                            e.target.value = masked;
                            setValue("email", masked, { shouldValidate: true });
                          },
                        })}
                        title="email"
                        type="email"
                        inputMode="email"
                        placeholder="you@example.com"
                        className="input-text"
                        style={errors.email ? { borderColor: "#dc2626" } : undefined}
                      />
                      {errors.email && (
                        <span style={{ display: "block", color: "#dc2626", fontSize: "11.5px", marginTop: "4px" }}>
                          {errors.email.message}
                        </span>
                      )}
                    </p>
                    <p className="form-row form-row-last">
                      <label className="text">Phone Number *</label>
                      <input
                        {...register("phone", {
                          required: "Phone number is required",
                          pattern: {
                            value: PAKISTAN_PHONE_REGEX,
                            message: "Enter a valid PK mobile (03XX-XXXXXXX or +92 3XX XXXXXXX)",
                          },
                          onChange: (e) => {
                            const masked = maskPakistanPhone(e.target.value);
                            e.target.value = masked;
                            setValue("phone", masked, { shouldValidate: true });
                          },
                        })}
                        title="phone"
                        type="tel"
                        inputMode="tel"
                        placeholder="0314-9784156 or +92 314 9784156"
                        className="input-text"
                        style={errors.phone ? { borderColor: "#dc2626" } : undefined}
                      />
                      {errors.phone && (
                        <span style={{ display: "block", color: "#dc2626", fontSize: "11.5px", marginTop: "4px" }}>
                          {errors.phone.message}
                        </span>
                      )}
                    </p>
                    <p className="form-row form-row-first">
                      <label className="text">Province / State</label>
                      <SearchableSelect
                        title="state"
                        options={provinceNames}
                        value={selectedProvince}
                        searchPlaceholder="Search province..."
                        onChange={(newProv) => {
                          setValue("state", newProv);
                          const prov = pakistanLocations.provinces.find(
                            (p) => p.name === newProv
                          );
                          if (prov && prov.cities.length > 0) {
                            setValue("city", prov.cities[0]);
                          }
                        }}
                        required
                      />
                    </p>
                    <p className="form-row form-row-last">
                      <label className="text">City</label>
                      <SearchableSelect
                        title="city"
                        options={availableCities}
                        value={selectedCity}
                        searchPlaceholder="Search city..."
                        onChange={(newCity) => setValue("city", newCity)}
                        required
                      />
                    </p>
                    <p
                      className="form-row"
                      style={{ width: "100%", clear: "both" }}
                    >
                      <label className="text">Complete Street Address *</label>
                      <textarea
                        {...register("address", {
                          required: "Complete delivery address is required",
                          pattern: {
                            value: ADDRESS_REGEX,
                            message: "Please enter a complete address (at least 8 characters)",
                          },
                          onChange: (e) => {
                            const masked = maskAddress(e.target.value);
                            e.target.value = masked;
                            setValue("address", masked, { shouldValidate: true });
                          },
                        })}
                        title="address"
                        rows={3}
                        placeholder="House #, Street, Area"
                        className="input-text"
                        style={{
                          width: "100%",
                          borderRadius: "20px",
                          padding: "12px 20px",
                          border: errors.address ? "1px solid #dc2626" : "1px solid #eeeeee",
                          resize: "vertical",
                        }}
                      />
                      {errors.address && (
                        <span style={{ display: "block", color: "#dc2626", fontSize: "11.5px", marginTop: "4px" }}>
                          {errors.address.message}
                        </span>
                      )}
                    </p>
                    <p
                      className="form-row"
                      style={{ width: "100%", clear: "both" }}
                    >
                      <label className="text">
                        Delivery Instructions Gift Note
                      </label>
                      <textarea
                        {...register("adminNotes")}
                        title="notes"
                        rows={3}
                        placeholder="Call before delivery or wrap as gift"
                        className="input-text"
                        style={{
                          width: "100%",
                          borderRadius: "20px",
                          padding: "12px 20px",
                          border: "1px solid #eeeeee",
                          resize: "vertical",
                        }}
                      />
                    </p>
                    {/* Payment Method directly on Checkout Form */}
                    <div
                      className="payment-method"
                      style={{
                        width: "100%",
                        clear: "both",
                        marginTop: "24px",
                        paddingTop: "20px",
                        borderTop: "1px solid #eeeeee",
                      }}
                    >
                      <h3 className="title-form" style={{ marginBottom: "14px" }}>
                        Payment Method
                      </h3>
                      <div
                        className="group-button-payment"
                        style={{
                          display: "flex",
                          gap: "10px",
                          flexWrap: "nowrap",
                          alignItems: "stretch",
                          width: "100%",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setPaymentMethod("cod")}
                          style={{
                            flex: 1,
                            minWidth: 0,
                            borderRadius: "30px",
                            padding: "11px 12px",
                            border: "1px solid var(--color-primary)",
                            backgroundColor:
                              paymentMethod === "cod"
                                ? "var(--color-primary)"
                                : "#ffffff",
                            color:
                              paymentMethod === "cod" ? "#ffffff" : "#333333",
                            fontSize: "12px",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                            textAlign: "center",
                            margin: 0,
                          }}
                        >
                          Cash on Delivery
                        </button>

                        <div
                          style={{
                            position: "relative",
                            flex: 1,
                            minWidth: 0,
                            display: "flex",
                          }}
                        >
                          <span
                            style={{
                              position: "absolute",
                              top: "-10px",
                              right: "10px",
                              backgroundColor: "#222222",
                              color: "#ffffff",
                              fontSize: "9.5px",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: "0.06em",
                              padding: "3px 8px",
                              borderRadius: "12px",
                              lineHeight: 1.2,
                              zIndex: 2,
                              pointerEvents: "none",
                              boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                              whiteSpace: "nowrap",
                            }}
                          >
                            Coming Soon
                          </span>
                          <button
                            type="button"
                            disabled
                            style={{
                              width: "100%",
                              borderRadius: "30px",
                              padding: "11px 12px",
                              border: "1px solid #e0e0e0",
                              backgroundColor: "#f7f7f7",
                              color: "#999999",
                              fontSize: "12px",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: "0.04em",
                              cursor: "not-allowed",
                              opacity: 0.8,
                              whiteSpace: "nowrap",
                              textAlign: "center",
                              margin: 0,
                            }}
                          >
                            Card / Online
                          </button>
                        </div>
                      </div>
                      <p
                        style={{
                          marginTop: "12px",
                          marginBottom: 0,
                          fontSize: "13px",
                          color: "#666666",
                        }}
                      >
                        Pay in cash when your {siteConfig.name} package is
                        delivered to your doorstep.
                      </p>
                    </div>
                  </div>
                </div>
                {renderOrderSummary()}
              </div>
              <button
                type="submit"
                className="button button-payment"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Placing Order..." : "Place Order Now"}
              </button>
            </form>
          )}

          {step === "completed" && (
            <div className="end-checkout-wrapp" style={{ display: "block" }}>
              <div className="end-checkout checkout-form">
                <div className="icon"></div>
                <h3 className="title-checkend">
                  Congratulations! Your {siteConfig.name} order{" "}
                  {placedOrder ? `#${placedOrder.orderNumber}` : ""} has been
                  received.
                </h3>
                <div className="sub-title">
                  Thank you for choosing {siteConfig.name}. Our team has received
                  your order and will contact you on
                  WhatsApp or Email with tracking details shortly.
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                    marginTop: "20px",
                  }}
                >
                  {placedOrder && (
                    <a
                      href={storeWhatsappLink}
                      target="_blank"
                      rel="noreferrer"
                      className="button btn-return"
                      style={{
                        backgroundColor: "#1f7a4c",
                        borderColor: "#1f7a4c",
                        color: "#fff",
                      }}
                    >
                      <i
                        className="fa fa-whatsapp"
                        style={{ marginRight: "8px" }}
                      ></i>
                      Confirm on WhatsApp
                    </a>
                  )}
                  <Link href="/shop" className="button btn-return">
                    Return to Store
                  </Link>
                </div>
              </div>
            </div>
          )}
          {(voucherNotice || voucherCalc.infoMessage) && (
            <div
              role="status"
              style={{
                marginTop: "10px",
                padding: "9px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                lineHeight: 1.45,
                display: "flex",
                alignItems: "flex-start",
                gap: "8px",
                background:
                  voucherNotice?.type === "success" && !voucherCalc.infoMessage
                    ? "#f0fdf4"
                    : "#fffbeb",
                border:
                  voucherNotice?.type === "success" && !voucherCalc.infoMessage
                    ? "1px solid #bbf7d0"
                    : "1px solid #fde68a",
                color:
                  voucherNotice?.type === "success" && !voucherCalc.infoMessage
                    ? "#166534"
                    : "#92400e",
              }}
            >
              <i
                className={`fa ${
                  voucherNotice?.type === "success" && !voucherCalc.infoMessage
                    ? "fa-check-circle"
                    : "fa-info-circle"
                }`}
                style={{ marginTop: "2px", flexShrink: 0 }}
                aria-hidden="true"
              />
              <span>{voucherCalc.infoMessage || voucherNotice?.text}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
