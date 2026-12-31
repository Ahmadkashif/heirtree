import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { product } from "@config";
import "./globals.css";

const head = localFont({ src: "../fonts/besley.woff2", weight: "400 900", variable: "--head", display: "swap" });
const text = localFont({ src: "../fonts/libre-franklin.woff2", weight: "100 900", variable: "--text", display: "swap" });

export function generateMetadata(): Metadata {
  const description = "For title companies, closing attorneys and legal aid. Draw the family, and see what share of the land each heir holds and which proofs are missing.";
  return {
    metadataBase: new URL(process.env.APP_URL || `http://127.0.0.1:${process.env.PORT || product.port}`),
    title: { default: `${product.name}: who owns land that passed without a will`, template: `%s | ${product.name}` }, description,
    openGraph: { siteName: product.name, type: "website", description, images: [{ url: "/share.png", width: 1200, height: 630, alt: "A plat of one lot cut into 23 strips, one for each heir" }] },
    twitter: { card: "summary_large_image" },
  };
}
// The public address is set when the server starts, not when it is built.
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#e7eeee" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${head.variable} ${text.variable}`}><body>{children}</body></html>;
}
