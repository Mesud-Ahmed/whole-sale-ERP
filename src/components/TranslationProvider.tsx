"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { translations, type Lang } from "../lib/i18n";

type TContext = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
};

const TranslationContext = createContext<TContext | undefined>(undefined);

export function TranslationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangRaw] = useState<Lang>("en");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("lang") as Lang | null;
      if (stored === "en" || stored === "am") setLangRaw(stored);
      else if (navigator.language && navigator.language.startsWith("am"))
        setLangRaw("am");
    } catch (e) {}
  }, []);

  const setLang = (l: Lang) => {
    setLangRaw(l);
    try {
      window.localStorage.setItem("lang", l);
    } catch (e) {}
  };

  const t = (key: string) => {
    return (translations[lang] && translations[lang][key]) || key;
  };

  const value = useMemo(() => ({ lang, setLang, t }), [lang]);

  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
}

export function useTranslation() {
  const ctx = useContext(TranslationContext);
  if (!ctx)
    throw new Error("useTranslation must be used within TranslationProvider");
  return ctx;
}
