"use client";
import React from "react";
import { TranslationProvider } from "./TranslationProvider";
import ClientHeader from "./ClientHeader";

export default function ClientProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TranslationProvider>
      <ClientHeader />
      {children}
    </TranslationProvider>
  );
}
