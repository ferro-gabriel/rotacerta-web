import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RotaCerta — Planeje, viaje, lembre.",
  description: "Planejamento de roteiro de viagem com assistência de IA.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}</body>
    </html>
  );
}
