import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoPilot AI",
  description: "AI service advisor for independent auto repair shops",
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
