import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Goals To Do",
  description: "One vision. Three goals. This week.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
