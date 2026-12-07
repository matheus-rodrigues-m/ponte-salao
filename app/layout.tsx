import type { Metadata } from "next";
import { Barlow_Condensed, DM_Sans } from "next/font/google";
import { PrototypeRibbon } from "@/components/ui/PrototypeRibbon";
import "./globals.css";

// Substitutas abertas das fontes da marca (DESIGN.md §3.1)
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ponte Delivery → Salão · Protótipo",
  description:
    "Protótipo para o iFood Comer Fora: o restaurante convida clientes de delivery que moram perto para a primeira visita ao salão.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${dmSans.variable} ${barlowCondensed.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <PrototypeRibbon />
        {children}
      </body>
    </html>
  );
}
