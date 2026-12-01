import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Top Açaíteria | Monte seu Açaí em 3D • Delivery em Itatiaia - RJ",
  description:
    "Peça seu açaí na Top Açaíteria! Monte seu copo em 3D em tempo real, escolha frutas, complementos, desenhe sua cobertura e acompanhe seu delivery em Itatiaia - RJ.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen flex flex-col antialiased selection:bg-yellow-400 selection:text-purple-950">
        <StoreProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
