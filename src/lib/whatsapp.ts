import type { CartItem, SiteSettings } from "@/types/catalog";

export interface CustomerDetails {
  customerName: string;
  phone: string;
  deliveryLocation: string;
  gstin?: string;
}

export function computeCartTotals(items: CartItem[]) {
  let totalCft = 0;
  let totalSqft = 0;
  let totalUnits = 0;

  for (const item of items) {
    totalUnits += item.quantity;
    if (item.estimatedCft) totalCft += item.estimatedCft;
    if (item.estimatedSqft) totalSqft += item.estimatedSqft;
  }

  return {
    totalProducts: items.length,
    totalUnits,
    totalCft: Number(totalCft.toFixed(2)),
    totalSqft: Number(totalSqft.toFixed(2)),
  };
}

export function formatWhatsAppMessage(
  settings: SiteSettings,
  customer: CustomerDetails,
  items: CartItem[]
): { message: string; summaryText: string } {
  const header = (
    settings.whatsapp_header_template ||
    "*HINDUSTAN SAW MILLS & WOOD INDUSTRIES*\n_Product Pricing & Availability Enquiry_"
  ).replace(/\\n/g, "\n");

  const footer = (
    settings.whatsapp_footer_template ||
    "Please share the latest quotation & stock availability."
  ).replace(/\\n/g, "\n");

  const totals = computeCartTotals(items);
  const volumeParts: string[] = [];
  if (totals.totalCft > 0) volumeParts.push(`Est. ${totals.totalCft} CFT`);
  if (totals.totalSqft > 0) volumeParts.push(`${totals.totalSqft} Sq.Ft`);

  const summaryText = `${totals.totalProducts} Item${
    totals.totalProducts === 1 ? "" : "s"
  } (${totals.totalUnits} ${totals.totalUnits === 1 ? "Unit" : "Units"})${
    volumeParts.length ? ` | Total ${volumeParts.join(", ")}` : ""
  }`;

  const itemLines = items
    .map((item, idx) => {
      const volStr = item.estimatedCft
        ? ` (Est. ${item.estimatedCft.toFixed(2)} CFT)`
        : item.estimatedSqft
        ? ` (${item.estimatedSqft.toFixed(0)} Sq.Ft)`
        : "";
      const noteStr = item.cuttingNote
        ? `\n   Note: ${item.cuttingNote}`
        : "";
      return `${idx + 1}. *${item.productName}* (${item.origin} • ${
        item.grade
      })\n   Size: ${item.specSummary} | Qty: ${item.quantity} ${
        item.unitLabel
      }${volStr}${noteStr}`;
    })
    .join("\n");

  const lines = [
    header,
    "",
    `*Customer:* ${customer.customerName.trim()}`,
    `*Phone:* ${customer.phone.trim()}`,
    `*Delivery Location:* ${customer.deliveryLocation.trim()}`,
    ...(customer.gstin?.trim() ? [`*GSTIN:* ${customer.gstin.trim()}`] : []),
    "",
    "*Requested Wood & Materials:*",
    itemLines,
    "",
    `*Summary:* ${summaryText}`,
    footer,
  ];

  return {
    message: lines.join("\n"),
    summaryText,
  };
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string) {
  const digits = whatsappNumber.replace(/\D/g, "") || "917996222900";
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
