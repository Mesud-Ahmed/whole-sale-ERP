import "./styles/globals.css";
import React from "react";
import ClientProviders from "../components/ClientProviders";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ClientProviders>
          <main className="min-h-screen bg-gray-50">{children}</main>
        </ClientProviders>
      </body>
    </html>
  );
}
