import type { Metadata } from "next";
import { Suspense } from "react";
import { Nunito, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import HashScroll from "@/components/HashScroll";
import ScrollRestore from "@/components/ScrollRestore";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  title: "Little City Life",
  description:
    "Classes, camps, afterschool programs, museums, and events for NYC families — starting on the Upper West Side.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${jakarta.variable} ${nunito.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <Suspense fallback={null}>
          <ScrollRestore />
        </Suspense>
        <Suspense fallback={null}>
          <HashScroll />
        </Suspense>
        <Nav />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
