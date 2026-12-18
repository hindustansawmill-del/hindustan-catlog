import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hindustan Saw Mills & Wood Industries | Timber & Plywood Catalog (Est. 1971)",
  description:
    "Trusted Timber Suppliers Since 1971 in Mysuru, Karnataka. Seasoned Burma & Ghana Teakwood, Honne, Mahogany, Round Logs, Sawn Planks, K-Board Readyboards & Shuttering Plywood.",
  icons: {
    icon: [
      { url: "/logo.jpg", type: "image/jpeg" },
      { url: "/logo-fallback.svg", type: "image/svg+xml" },
    ],
    apple: "/logo.jpg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#171717",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-screen bg-[#DCE0D9] text-[#222222] antialiased selection:bg-[#494331] selection:text-[#EAECE7]">
        {children}
      </body>
    </html>
  );
}
