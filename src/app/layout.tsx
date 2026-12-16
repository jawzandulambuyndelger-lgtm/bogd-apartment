import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "./globals.css";

const description = "Зайсан дахь BOGD APARTMENT — бүрэн цутгамал хийцлэлтэй, 16 давхар, 2 блок, 210 айлын орон сууц. 40.80–81.28 м², 2 болон 3 өрөөний сонголт. 2027 оны II улиралд ашиглалтад орох төлөвлөгөөтэй.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "BOGD APARTMENT | Зайсан дахь таны шинэ гэр",
  description,
  applicationName: "BOGD APARTMENT",
  keywords: ["BOGD APARTMENT", "Богд апартмент", "Зайсан орон сууц", "Zaisan apartments", "Улаанбаатар"],
  openGraph: {
    title: "BOGD APARTMENT",
    description,
    type: "website",
    locale: "mn_MN",
    alternateLocale: "en_US",
    siteName: "BOGD APARTMENT",
    images: [{ url: "/images/bogd/01-bogd-building-render.webp", width: 1401, height: 1123, alt: "BOGD APARTMENT architectural render" }],
  },
  twitter: { card: "summary_large_image", title: "BOGD APARTMENT", description, images: ["/images/bogd/01-bogd-building-render.webp"] },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#081B2B" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="mn"><body>{children}</body></html>;
}
