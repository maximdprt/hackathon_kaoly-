"use client";

import { useEffect, useState } from "react";

export default function PromptPage() {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    fetch("/prompt-brevane-os.md").then((r) => r.text()).then(setText);
  }, []);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <a href="/" className="text-sm text-ice-700 hover:underline">← Retour au brainstorm</a>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Prompt : construire Brévane OS</h1>
          <p className="mt-2 text-muted">À donner à Codex. Fichier : docs/prompt-brevane-os.md</p>
        </div>
        <button onClick={copy} className="rounded bg-ink px-4 py-2 text-sm font-medium text-white">
          {copied ? "Copié" : "Copier le prompt"}
        </button>
      </div>
      <pre className="mt-6 whitespace-pre-wrap rounded-lg border border-line bg-white p-6 font-sans text-[14px] leading-relaxed">{text || "Chargement…"}</pre>
    </main>
  );
}
