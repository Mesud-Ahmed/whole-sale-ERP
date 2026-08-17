"use client";
import React, { useEffect, useState } from "react";
import { useTranslation } from "./TranslationProvider";

export default function DemoToggle() {
  const { t } = useTranslation();
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      setEnabled(
        Boolean(
          window.localStorage.getItem("demoMode") ||
          document.cookie.includes("demoMode=1"),
        ),
      );
    } catch (e) {}
  }, []);

  async function enable() {
    setLoading(true);
    const res = await fetch("/api/demo/seed", { method: "POST" });
    setLoading(false);
    if (res.ok) {
      window.localStorage.setItem("demoMode", "1");
      setEnabled(true);
    } else {
      const j = await res.json();
      alert(j?.error || "Failed to enable demo");
    }
  }

  async function resetDemo() {
    if (!confirm("Reset demo data?")) return;
    setLoading(true);
    const res = await fetch("/api/demo/seed", { method: "POST" });
    setLoading(false);
    if (res.ok) {
      alert("Demo data reset");
    } else {
      const j = await res.json();
      alert(j?.error || "Failed to reset demo");
    }
  }

  async function clear() {
    if (!confirm("Clear demo data? This will remove demo business records."))
      return;
    setLoading(true);
    const res = await fetch("/api/demo/clear", { method: "POST" });
    setLoading(false);
    if (res.ok) {
      window.localStorage.removeItem("demoMode");
      setEnabled(false);
      alert("Demo cleared");
    } else {
      const j = await res.json();
      alert(j?.error || "Failed to clear demo");
    }
  }

  if (!enabled)
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={enable}
          className="px-2 py-1 bg-yellow-400 rounded text-sm"
          disabled={loading}
        >
          {loading ? "..." : "Enable Demo"}
        </button>
      </div>
    );

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm px-2 py-1 bg-yellow-300 rounded">Demo Mode</span>
      <button
        onClick={resetDemo}
        className="text-sm px-2 py-1 border rounded"
        disabled={loading}
      >
        Reset Demo Data
      </button>
      <button
        onClick={clear}
        className="text-sm px-2 py-1 border rounded"
        disabled={loading}
      >
        Clear Demo
      </button>
    </div>
  );
}
