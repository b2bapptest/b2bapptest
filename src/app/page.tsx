"use client";

import { useState } from "react";

type UiLang = "es" | "en";

type Scenario = {
  id: string;
  difficulty: { es: string; en: string };
  title: { es: string; en: string };
  prompt: { es: string; en: string };
  clientRegion: string;
  openingLineEn: string;
};

const SCENARIOS: Scenario[] = [
  {
    id: "retention-price",
    difficulty: { es: "Media", en: "Medium" },
    title: {
      es: "Retención: Cliente US molesto por subida de tarifa",
      en: "Retention: US Customer upset over price hike",
    },
    prompt: {
      es: "El cliente en EE. UU. quiere cancelar porque notó un cobro mayor en su factura.",
      en: "The US customer wants to cancel after noticing a higher charge on their bill.",
    },
    clientRegion: "US Customer (English only)",
    openingLineEn:
      "Hey, I looked at my bill this month and it went up. Unless you can fix this today, I want to cancel.",
  },
  {
    id: "upsell-addon",
    difficulty: { es: "Fácil", en: "Easy" },
    title: {
      es: "Venta adicional: Ofrecer complemento a cliente US",
      en: "Upsell: Pitching an add-on to a US customer",
    },
    prompt: {
      es: "El cliente en EE. UU. ya confirmó su orden principal; evalúa sumar protección extra.",
      en: "The US customer already confirmed their main order and is considering extra protection.",
    },
    clientRegion: "US Customer (English only)",
    openingLineEn:
      "Alright, my main order is all set. What exactly is that extra add-on you mentioned?",
  },
  {
    id: "objection-competitor",
    difficulty: { es: "Difícil", en: "Hard" },
    title: {
      es: "Objeción: Comparación con competidor en EE. UU.",
      en: "Objection: Comparing with a US competitor",
    },
    prompt: {
      es: "El cliente en EE. UU. dice que otro proveedor le ofrece más por menos dinero.",
      en: "The US customer says another provider offers more for less money.",
    },
    clientRegion: "US Customer (English only)",
    openingLineEn:
      "Honestly, another company is offering me something similar for less. Why should I stay with you?",
  },
];

const UI_TEXT = {
  es: {
    badge: "MVP Entrenador de Voz BPO",
    title: "Cabina de Práctica para Agentes",
    subtitle:
      "Cambia el idioma de la plataforma entre español e inglés. El cliente simulado siempre hablará en inglés (US).",
    langLabel: "Idioma plataforma",
    difficulty: "Dificultad",
    activeScenario: "Escenario activo",
    status: "Estado",
    inCall: "En llamada",
    ready: "Listo para iniciar",
    clientLineLabel: "Frase inicial del cliente (US · Inglés)",
    startCall: "Iniciar llamada",
    endCall: "Colgar llamada",
  },
  en: {
    badge: "BPO Voice Trainer MVP",
    title: "Agent Practice Booth",
    subtitle:
      "Switch the platform language between Spanish and English. The simulated customer will always speak US English.",
    langLabel: "Platform language",
    difficulty: "Difficulty",
    activeScenario: "Active scenario",
    status: "Status",
    inCall: "On call",
    ready: "Ready to start",
    clientLineLabel: "Customer opening line (US · English)",
    startCall: "Start call",
    endCall: "End call",
  },
} as const;

export default function VoiceTrainerHome() {
  const [uiLang, setUiLang] = useState<UiLang>("es");
  const [selectedId, setSelectedId] = useState<string>(SCENARIOS[0].id);
  const [isCallActive, setIsCallActive] = useState<boolean>(false);
  const [seconds, setSeconds] = useState<number>(0);

  const t = UI_TEXT[uiLang];
  const activeScenario =
    SCENARIOS.find((item) => item.id === selectedId) ?? SCENARIOS[0];

  const handleToggleCall = () => {
    if (!isCallActive) {
      setIsCallActive(true);
      setSeconds(1);
    } else {
      setIsCallActive(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="border-b border-slate-800 pb-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-emerald-400">
              {t.badge}
            </p>
            <h1 className="text-2xl md:text-3xl font-bold mt-1">{t.title}</h1>
            <p className="text-sm text-slate-400 mt-1">{t.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl p-1.5">
            <span className="text-xs text-slate-400 px-2">{t.langLabel}:</span>
            <button
              type="button"
              onClick={() => setUiLang("es")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                uiLang === "es"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setUiLang("en")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                uiLang === "en"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              EN
            </button>
          </div>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SCENARIOS.map((scenario) => {
            const isSelected = scenario.id === activeScenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                disabled={isCallActive}
                onClick={() => setSelectedId(scenario.id)}
                className={`text-left p-4 rounded-xl border transition ${
                  isSelected
                    ? "border-emerald-400 bg-slate-900"
                    : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                } disabled:opacity-60`}
              >
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {t.difficulty}: {scenario.difficulty[uiLang]}
                </span>
                <h2 className="font-semibold mt-2 text-sm md:text-base">
                  {scenario.title[uiLang]}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {scenario.prompt[uiLang]}
                </p>
              </button>
            );
          })}
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-400">{t.activeScenario}</span>
              <h3 className="text-lg font-semibold">
                {activeScenario.title[uiLang]}
              </h3>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block">{t.status}</span>
              <span
                className={`text-sm font-medium ${
                  isCallActive ? "text-emerald-400" : "text-slate-400"
                }`}
              >
                {isCallActive ? `${t.inCall} (${seconds}s)` : t.ready}
              </span>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <p className="text-xs uppercase text-slate-400 mb-1">
              {t.clientLineLabel}
            </p>
            <p className="text-sm md:text-base text-slate-200">
              &ldquo;{activeScenario.openingLineEn}&rdquo;
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleToggleCall}
              className={`px-5 py-2.5 rounded-lg font-medium text-sm transition cursor-pointer ${
                isCallActive
                  ? "bg-rose-600 hover:bg-rose-500 text-white"
                  : "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
              }`}
            >
              {isCallActive ? t.endCall : t.startCall}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}