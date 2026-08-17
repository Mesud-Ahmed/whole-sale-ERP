"use client";
import React from "react";
import { useTranslation } from "./TranslationProvider";

export default function LanguageToggle() {
  const { lang, setLang, t } = useTranslation();
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => setLang("en")}
        className={`px-2 py-1 rounded ${lang === "en" ? "bg-gray-200" : ""}`}
      >
        {t("english")}
      </button>
      <button
        onClick={() => setLang("am")}
        className={`px-2 py-1 rounded ${lang === "am" ? "bg-gray-200" : ""}`}
      >
        {t("amharic")}
      </button>
    </div>
  );
}
