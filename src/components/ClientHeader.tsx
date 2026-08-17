"use client";
import React from "react";
import Link from "next/link";
import LanguageToggle from "./LanguageToggle";
import DemoToggle from "./DemoToggle";
import { useTranslation } from "./TranslationProvider";

export default function ClientHeader() {
  const { t } = useTranslation();
  return (
    <header className="bg-white border-b">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <nav className="flex items-center gap-4">
          <Link href="/dashboard" className="text-sm font-semibold">
            {t("dashboard")}
          </Link>
          <Link href="/products" className="text-sm">
            {t("products")}
          </Link>
          <Link href="/customers" className="text-sm">
            {t("customers")}
          </Link>
          <Link href="/sales" className="text-sm">
            {t("sales")}
          </Link>
        </nav>
        <div className="flex items-center gap-4">
          <DemoToggle />
          <LanguageToggle />
        </div>
      </div>
    </header>
  );
}
