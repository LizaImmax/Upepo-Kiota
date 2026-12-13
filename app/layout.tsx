import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getViewer } from "@/lib/auth";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-display", weight: ["600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Upepo Kiota: the Upepo ecosystem's incubator", template: "%s · Upepo Kiota" },
  description:
    "Upepo Kiota is the incubator of the Upepo ecosystem. It takes promising technical ideas from a first prototype to a venture-ready project.",
  openGraph: { siteName: "Upepo Kiota", type: "website" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <Header signedIn={Boolean(viewer)} isStaff={Boolean(viewer?.isStaff)} />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
