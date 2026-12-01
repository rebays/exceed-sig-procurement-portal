import type { Metadata } from "next";
// Self-hosted fonts: the build works on networks without access to Google Fonts.
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SIG ICT Procurement Portal", template: "%s · SIG ICT Procurement" },
  description:
    "Exceed Enterprise Limited ICT e-catalogue and procurement portal for the Solomon Islands Government ICT Services Department.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: next-themes sets the theme class before hydration,
    // and browser extensions commonly add attributes to <html>.
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
