import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { CustomCursor } from "@/components/ui/custom-cursor";
import { RightClickPreventer } from "@/components/ui/right-click-preventer";
import { NewYearTheme } from "@/components/seasonal/new-year-theme";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Flaminco | Advertising Agency",
  description: "Maximize your growth with our expert advertising.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Mark JS as available before paint so scroll-reveal elements start
            hidden only when they can actually be revealed (no flash, and no
            permanently-hidden content if JS is disabled). */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
      </head>
      <body
        className={`${inter.variable} font-sans antialiased`}
      >
        <RightClickPreventer />
        <CustomCursor />
        {children}
        <NewYearTheme />
      </body>
    </html>
  );
}
