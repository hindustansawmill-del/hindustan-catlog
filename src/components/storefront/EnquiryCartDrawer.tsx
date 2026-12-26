"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import type { CartItem, SiteSettings } from "@/types/catalog";
import {
  buildWhatsAppUrl,
  computeCartTotals,
  formatWhatsAppMessage,
} from "@/lib/whatsapp";

interface EnquiryCartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: SiteSettings;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onClearCart: () => void;
}

export function EnquiryCartDrawer({
  isOpen,
  onClose,
  items,
  settings,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: EnquiryCartDrawerProps) {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [gstin, setGstin] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const totals = computeCartTotals(items);

  const validate = () => {
    if (items.length === 0) {
      setErrorMsg("Your enquiry cart is empty. Add timber or plywood first.");
      return false;
    }
    if (!customerName.trim()) {
      setErrorMsg("Please enter your Name or Firm Name.");
      return false;
    }
    if (!phone.trim() || phone.replace(/\D/g, "").length < 8) {
      setErrorMsg("Please enter a valid WhatsApp / Mobile number.");
      return false;
    }
    if (!deliveryLocation.trim()) {
      setErrorMsg("Please enter your Delivery Location / City.");
      return false;
    }
    setErrorMsg("");
    return true;
  };

  const handleAskWhatsApp = async () => {
    if (!validate()) return;
    setSubmitting(true);

    const { message, summaryText } = formatWhatsAppMessage(
      settings,
      { customerName, phone, deliveryLocation, gstin },
      items
    );

    try {
      await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName,
          phone,
          delivery_location: deliveryLocation,
          gstin,
          items,
          summary_text: summaryText,
          whatsapp_message: message,
        }),
      });
    } catch {
      // Non-blocking: still open WhatsApp even if logging fails offline
    } finally {
      setSubmitting(false);
    }

    const url = buildWhatsAppUrl(settings.whatsapp_number, message);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopyMessage = async () => {
    if (items.length === 0) {
      setErrorMsg("Add at least one item to copy the enquiry message.");
      return;
    }
    const { message } = formatWhatsAppMessage(
      settings,
      {
        customerName: customerName || "Customer",
        phone: phone || "—",
        deliveryLocation: deliveryLocation || "Mysuru / Karnataka",
        gstin,
      },
      items
    );
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setErrorMsg("Unable to copy automatically. Please use WhatsApp CTA.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-[#C1BCAC] bg-[#E7EAE4] text-[#222222] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#C1BCAC] bg-[#222222] px-5 py-4 text-[#E7EAE4]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#C1BCAC]" />
            <div>
              <h2 className="font-serif text-xl font-semibold leading-none">
                Timber Enquiry Cart
              </h2>
              <p className="mt-1 text-[11px] text-[#C1BCAC]">
                {totals.totalProducts} item
                {totals.totalProducts === 1 ? "" : "s"} · No upfront payment
                required
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="rounded-xl border border-[#3a3832] px-2 py-1 text-[10px] uppercase tracking-wider text-[#C1BCAC] hover:text-white"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="rounded-xl border border-[#3a3832] p-1.5 text-[#E7EAE4] hover:bg-[#2a2925]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="h-10 w-10 text-[#878472] mb-3" />
              <p className="font-serif text-xl font-semibold text-[#222222]">
                Your Enquiry Cart is Empty
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#878472]">
                Select any timber lot, sawn plank, or shuttering plywood and
                configure your required dimensions to request a quotation.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.cartItemId}
                className="rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/65 p-3.5"
              >
                <div className="flex gap-3">
                  <img
                    src={item.thumbnail}
                    alt={item.productName}
                    className="h-16 w-16 shrink-0 rounded-xl border border-[#C1BCAC] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-base font-semibold leading-snug text-[#222222]">
                        {item.productName}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.cartItemId)}
                        aria-label="Remove item"
                        className="text-[#878472] hover:text-red-700 p-0.5"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#878472]">
                      {item.speciesName} · {item.origin} · {item.grade}
                    </p>
                    <p className="mt-1 font-mono text-xs text-[#494331] tabular-nums">
                      {item.specSummary}
                    </p>
                    {item.cuttingNote && (
                      <p className="mt-1 text-[11px] italic text-[#494331]">
                        Note: {item.cuttingNote}
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-xl border border-[#C1BCAC] bg-[#E7EAE4]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartItemId, -1)}
                          className="px-2 py-1 hover:bg-[#DCE0D9]"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2.5 font-mono text-xs font-semibold tabular-nums">
                          {item.quantity} {item.unitLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartItemId, 1)}
                          className="px-2 py-1 hover:bg-[#DCE0D9]"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      {item.estimatedCft ? (
                        <span className="font-mono text-xs font-bold text-[#494331] tabular-nums">
                          Est. {item.estimatedCft.toFixed(2)} CFT
                        </span>
                      ) : item.estimatedSqft ? (
                        <span className="font-mono text-xs font-bold text-[#494331] tabular-nums">
                          {item.estimatedSqft.toFixed(0)} Sq.Ft
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bottom Summary & Customer Form */}
        {items.length > 0 && (
          <div className="border-t border-[#C1BCAC] bg-[#DCE0D9] p-4 sm:p-5 space-y-3.5">
            {/* Totals Bar */}
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-2.5 text-center">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#878472]">
                  Products
                </div>
                <div className="font-mono text-sm font-bold tabular-nums">
                  {totals.totalProducts}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#878472]">
                  Total Units
                </div>
                <div className="font-mono text-sm font-bold tabular-nums">
                  {totals.totalUnits}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#878472]">
                  Est. Volume
                </div>
                <div className="font-mono text-xs font-bold text-[#494331] tabular-nums">
                  {totals.totalCft > 0 ? `${totals.totalCft} CFT` : ""}
                  {totals.totalCft > 0 && totals.totalSqft > 0 ? " / " : ""}
                  {totals.totalSqft > 0 ? `${totals.totalSqft} SqFt` : ""}
                  {totals.totalCft === 0 && totals.totalSqft === 0 ? "Custom" : ""}
                </div>
              </div>
            </div>

            {/* Customer Details Form */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer / Firm Name *"
                className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-3 py-2 text-xs text-[#222222] placeholder:text-[#878472] focus:border-[#494331] focus:outline-none"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="WhatsApp / Mobile Number *"
                className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-3 py-2 font-mono text-xs text-[#222222] placeholder:font-sans placeholder:text-[#878472] focus:border-[#494331] focus:outline-none"
              />
              <input
                type="text"
                value={deliveryLocation}
                onChange={(e) => setDeliveryLocation(e.target.value)}
                placeholder="Delivery Location / City *"
                className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-3 py-2 text-xs text-[#222222] placeholder:text-[#878472] focus:border-[#494331] focus:outline-none"
              />
              <input
                type="text"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="GSTIN (Optional for B2B)"
                className="rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-3 py-2 font-mono text-xs text-[#222222] placeholder:font-sans placeholder:text-[#878472] focus:border-[#494331] focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-red-700">{errorMsg}</p>
            )}

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={handleAskWhatsApp}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white shadow-sm transition-colors disabled:opacity-60"
              >
                <MessageCircle className="h-4 w-4" />
                <span>
                  {submitting
                    ? "Preparing Quotation..."
                    : "Ask Pricing in WhatsApp"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyMessage}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#494331] hover:border-[#494331] transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                    <span>Enquiry Message Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Enquiry Message</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
