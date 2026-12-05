"use client";

import { useState, useEffect } from "react";
import AuditForm from "@/components/AuditForm";
import ResultsDashboard from "@/components/ResultsDashboard";

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [scanKey, setScanKey] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('v');
    console.log("[page] Loaded, v param:", v, "scanKey:", scanKey);
    if (!v) {
      window.history.replaceState({}, '', window.location.href + '?v=' + Date.now());
    }
  }, []);

  useEffect(() => {
    if (result?.result) {
      console.log("[page] Result pages:", result.result.pages?.length || 0);
      console.log("[page] Aggregated sections:", result.result.aggregated_sections?.length || 0);
    }
  }, [result, scanKey]);

  const handleScan = async (scanUrl: string, depth: number) => {
    setLoading(true);
    setError("");
    setResult(null);
    setScanKey(k => k + 1);

    try {
      const response = await fetch(`/api/scan?t=${Date.now()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: scanUrl, depth }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Scan failed");
      }

      const data = await response.json();
      console.log("[page] Scan complete, pages:", data.result?.pages?.length || 0);
      setResult(data);
    } catch (err: any) {
      setError(err.message || "An error occurred during scan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">
            SEO Audit Service
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Профессиональный SEO-аудит на основе базы знаний DrMax.
            Проверьте технический фундамент, on-page оптимизацию, контент и архитектуру сайта.
          </p>
        </div>

        <AuditForm
          onSubmit={handleScan}
          loading={loading}
        />

        {error && (
          <div className="mt-8 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {result && result.result && (
          <ResultsDashboard key={scanKey} result={result.result} />
        )}
      </div>
    </main>
  );
}
