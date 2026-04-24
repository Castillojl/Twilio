import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dialer",
  description: "Local Twilio browser dialer",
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
