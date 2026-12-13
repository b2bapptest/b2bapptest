"use client";

import { useState } from "react";

type Scenario = {
  id: string;
  title: string;
  difficulty: string;
  prompt: string;
  openingLine: string;
};

const SCENARIOS: Scenario[] = [
  {
    id: "retention-price",
    title: "Retención: Cliente molesto por subida de tarifa",
    difficulty: "Media",
    prompt: "El cliente quiere cancelar porque notó un cobro mayor en su factura.",
    openingLine: "Hola, vi mi factura de este mes y subió. Si no me lo ajustan hoy, quiero cancelar.",
  },
  {
    id: "upsell-addon",
    title: "Venta adicional: Ofrecer complemento de seguridad",
    difficulty: "Fácil",
    prompt: "El cliente ya confirmó su orden principal; evalúa agregar protección extra.",
    openingLine: "Listo, ya quedó confirmada mi orden. ¿De qué se trata ese paquete adicional que mencionaste?",
  },
  {
    id: "objection-competitor",
    title: "Objeción: Comparación con otra empresa",
    difficulty: "Difícil",
    prompt: "El cliente dice que la competencia le ofrece más por menos dinero.",
    openingLine: "La verdad otra empresa me está ofreciendo algo parecido más barato, ¿por qué debería quedarme aquí?",
  },
];

export default function VoiceTrainerHome() {
  const [selectedId, setSelectedId] = useState<string>(SCENARIOS[0].id);
  const [isCallActive, setIsCallActive] = useState<boolean>(false);
  const [seconds, setSeconds] = useState<number>(0);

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
        <header className="border-b border-slate-800 pb-4">
          <p className="text-xs uppercase tracking-widest text-emerald-400">
            MVP Entrenador de Voz BPO
          </p>
          <h1 className="text-2xl md:text-3xl font-bold mt-1">
            Cabina de Práctica para Agentes
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Selecciona un escenario, inicia la simulación y practica tu respuesta antes de conectar Retell AI y Supabase.
          </p>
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
                  Dificultad: {scenario.difficulty}
                </span>
                <h2 className="font-semibold mt-2 text-sm md:text-base">
                  {scenario.title}
                </h2>
                <p className="text-xs text-slate-400 mt-1">{scenario.prompt}</p>
              </button>
            );
          })}
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-400">Escenario activo</span>
              <h3 className="text-lg font-semibold">{activeScenario.title}</h3>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block">Estado</span>
              <span
                className={`text-sm font-medium ${
                  isCallActive ? "text-emerald-400" : "text-slate-400"
                }`}
              >
                {isCallActive ? `En llamada (${seconds}s)` : "Listo para iniciar"}
              </span>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <p className="text-xs uppercase text-slate-400 mb-1">
              Frase inicial del cliente
            </p>
            <p className="text-sm md:text-base text-slate-200">
              &ldquo;{activeScenario.openingLine}&rdquo;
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
              {isCallActive ? "Colgar llamada" : "Iniciar llamada"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}