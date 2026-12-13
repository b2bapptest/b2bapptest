"use client";

import { useState } from "react";

type UiLang = "es" | "en";
type RoleId = "bdr" | "csm";
type ModeId = "interview" | "mock_call";

type SessionConfig = {
  title: { es: string; en: string };
  description: { es: string; en: string };
  counterpartRole: string;
  openingLineEn: string;
};

type RoleTrack = {
  id: RoleId;
  code: string;
  name: { es: string; en: string };
  summary: { es: string; en: string };
  modes: Record<ModeId, SessionConfig>;
};

const ROLE_TRACKS: RoleTrack[] = [
  {
    id: "bdr",
    code: "BDR",
    name: {
      es: "Business Development Representative",
      en: "Business Development Representative",
    },
    summary: {
      es: "Prospección outbound, calificación de leads y manejo de objeciones comerciales en mercado US.",
      en: "Outbound prospecting, lead qualification, and commercial objection handling for the US market.",
    },
    modes: {
      interview: {
        title: {
          es: "Entrevista BDR (Hiring Manager US)",
          en: "BDR Interview (US Hiring Manager)",
        },
        description: {
          es: "Evaluación de métricas, resiliencia al rechazo, estructura de pitch y experiencia en prospección B2B.",
          en: "Assessment of quota metrics, rejection resilience, pitch structure, and B2B prospecting experience.",
        },
        counterpartRole: "VP of Sales · US Tech Company",
        openingLineEn:
          "Thanks for joining today. Walk me through how you structure a cold outreach sequence and handle an immediate brush-off from a VP-level prospect.",
      },
      mock_call: {
        title: {
          es: "Mock Call BDR (Cold Call / Discovery US)",
          en: "BDR Mock Call (US Cold Call / Discovery)",
        },
        description: {
          es: "Llamada en frío con un prospecto ocupado en EE. UU.; debes ganar 30 segundos y agendar reunión.",
          en: "Cold call with a busy US prospect; earn 30 seconds of attention and book a discovery meeting.",
        },
        counterpartRole: "Director of Operations · US Prospect",
        openingLineEn:
          "Hi, you caught me right between meetings. Who is this and what is this regarding?",
      },
    },
  },
  {
    id: "csm",
    code: "CSM",
    name: {
      es: "Customer Success Manager",
      en: "Customer Success Manager",
    },
    summary: {
      es: "Retención de cuentas, QBRs, adopción de producto y prevención de churn con clientes US.",
      en: "Account retention, QBRs, product adoption, and churn prevention with US clients.",
    },
    modes: {
      interview: {
        title: {
          es: "Entrevista CSM (Head of CS US)",
          en: "CSM Interview (US Head of CS)",
        },
        description: {
          es: "Preguntas situacionales sobre cuentas en riesgo, expansión (upsell) y gestión de stakeholders.",
          en: "Situational questions covering at-risk accounts, account expansion, and stakeholder management.",
        },
        counterpartRole: "Head of Customer Success · US SaaS",
        openingLineEn:
          "Tell me about a time an enterprise client threatened to churn due to low adoption. How did you turn that account around?",
      },
      mock_call: {
        title: {
          es: "Mock Call CSM (Account Escalation / Renewal US)",
          en: "CSM Mock Call (US Escalation / Renewal)",
        },
        description: {
          es: "Llamada con un cliente en EE. UU. que cuestiona el ROI antes de su renovación anual.",
          en: "Call with a US client questioning product ROI ahead of their annual renewal.",
        },
        counterpartRole: "Operations Lead · US Enterprise Client",
        openingLineEn:
          "To be transparent, our renewal is next month and my leadership team isn't convinced we're getting enough value to justify the contract.",
      },
    },
  },
];

const UI_TEXT = {
  es: {
    brand: "CABINA DE ENTRENAMIENTO EJECUTIVO",
    title: "Simulador de Voz BDR & CSM",
    subtitle:
      "Selecciona el rol y el tipo de sesión. La interfaz se adapta a tu idioma; la contraparte en EE. UU. siempre interactúa en inglés.",
    langLabel: "Idioma",
    step1: "01 · Selecciona el rol",
    step2: "02 · Selecciona el formato de sesión",
    modeInterview: "Interview",
    modeInterviewSub: "Entrevista con reclutador / líder US",
    modeMockCall: "Mock Call",
    modeMockCallSub: "Llamada real simulada con prospecto o cliente US",
    activeSession: "Sesión configurada",
    counterpart: "Contraparte (US · Inglés)",
    status: "Estado",
    inCall: "En sesión",
    ready: "En espera",
    openingPrompt: "Intervención inicial (US English)",
    startSession: "Iniciar sesión",
    endSession: "Finalizar sesión",
  },
  en: {
    brand: "EXECUTIVE VOICE TRAINING STUDIO",
    title: "BDR & CSM Voice Simulator",
    subtitle:
      "Select your track and session format. Interface language toggles cleanly; your US counterpart always speaks English.",
    langLabel: "Language",
    step1: "01 · Select role track",
    step2: "02 · Select session format",
    modeInterview: "Interview",
    modeInterviewSub: "Live interview with a US hiring manager",
    modeMockCall: "Mock Call",
    modeMockCallSub: "Simulated live call with a US prospect or client",
    activeSession: "Configured session",
    counterpart: "Counterpart (US · English)",
    status: "Status",
    inCall: "Live session",
    ready: "Standby",
    openingPrompt: "Opening prompt (US English)",
    startSession: "Start session",
    endSession: "End session",
  },
} as const;

export default function VoiceTrainerHome() {
  const [uiLang, setUiLang] = useState<UiLang>("es");
  const [selectedRole, setSelectedRole] = useState<RoleId>("bdr");
  const [selectedMode, setSelectedMode] = useState<ModeId>("interview");
  const [isCallActive, setIsCallActive] = useState<boolean>(false);
  const [seconds, setSeconds] = useState<number>(0);

  const t = UI_TEXT[uiLang];
  const currentRole =
    ROLE_TRACKS.find((role) => role.id === selectedRole) ?? ROLE_TRACKS[0];
  const currentSession = currentRole.modes[selectedMode];

  const handleToggleCall = () => {
    if (!isCallActive) {
      setIsCallActive(true);
      setSeconds(1);
    } else {
      setIsCallActive(false);
    }
  };

  return (
    <main className="min-h-screen bg-black text-zinc-100 px-6 py-10 md:px-12 selection:bg-white selection:text-black">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header minimalista */}
        <header className="border-b border-zinc-800/80 pb-6 flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-400">
              {t.brand}
            </p>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-white">
              {t.title}
            </h1>
            <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
              {t.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 rounded-lg p-1">
            <span className="text-[11px] uppercase tracking-wider text-zinc-500 px-2.5">
              {t.langLabel}
            </span>
            <button
              type="button"
              onClick={() => setUiLang("es")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                uiLang === "es"
                  ? "bg-white text-black"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setUiLang("en")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                uiLang === "en"
                  ? "bg-white text-black"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              EN
            </button>
          </div>
        </header>

        {/* Paso 1: Selección de Rol (BDR / CSM) */}
        <section className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
            {t.step1}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROLE_TRACKS.map((role) => {
              const isSelected = role.id === selectedRole;
              return (
                <button
                  key={role.id}
                  type="button"
                  disabled={isCallActive}
                  onClick={() => setSelectedRole(role.id)}
                  className={`text-left p-6 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? "border-white bg-zinc-900/90"
                      : "border-zinc-800/80 bg-zinc-950 hover:border-zinc-600"
                  } disabled:opacity-50`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase tracking-widest px-2.5 py-0.5 rounded border border-zinc-700 text-zinc-200">
                      {role.code}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isSelected ? "bg-white" : "bg-zinc-800"
                      }`}
                    />
                  </div>
                  <h2 className="text-lg font-medium text-white mt-4">
                    {role.name[uiLang]}
                  </h2>
                  <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">
                    {role.summary[uiLang]}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Paso 2: Selección de Formato (Interview / Mock Call) */}
        <section className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
            {t.step2}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              disabled={isCallActive}
              onClick={() => setSelectedMode("interview")}
              className={`text-left p-5 rounded-xl border transition cursor-pointer ${
                selectedMode === "interview"
                  ? "border-white bg-zinc-900/90"
                  : "border-zinc-800/80 bg-zinc-950 hover:border-zinc-600"
              } disabled:opacity-50`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white tracking-wide">
                  {t.modeInterview}
                </span>
                <span className="text-[11px] font-mono text-zinc-400">
                  {currentRole.code} · 01
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1.5">
                {t.modeInterviewSub}
              </p>
            </button>

            <button
              type="button"
              disabled={isCallActive}
              onClick={() => setSelectedMode("mock_call")}
              className={`text-left p-5 rounded-xl border transition cursor-pointer ${
                selectedMode === "mock_call"
                  ? "border-white bg-zinc-900/90"
                  : "border-zinc-800/80 bg-zinc-950 hover:border-zinc-600"
              } disabled:opacity-50`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white tracking-wide">
                  {t.modeMockCall}
                </span>
                <span className="text-[11px] font-mono text-zinc-400">
                  {currentRole.code} · 02
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1.5">
                {t.modeMockCallSub}
              </p>
            </button>
          </div>
        </section>

        {/* Consola de Sesión Activa */}
        <section className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800/80 pb-5">
            <div className="space-y-1">
              <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                {t.activeSession} · {currentRole.code}
              </span>
              <h3 className="text-xl font-medium text-white">
                {currentSession.title[uiLang]}
              </h3>
              <p className="text-sm text-zinc-400">
                {currentSession.description[uiLang]}
              </p>
            </div>

            <div className="text-right space-y-1">
              <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500 block">
                {t.status}
              </span>
              <span
                className={`inline-flex items-center gap-2 text-xs font-mono px-3 py-1 rounded-full border ${
                  isCallActive
                    ? "border-white text-white bg-zinc-900"
                    : "border-zinc-800 text-zinc-400 bg-black"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isCallActive ? "bg-white animate-pulse" : "bg-zinc-600"
                  }`}
                />
                {isCallActive ? `${t.inCall} · ${seconds}s` : t.ready}
              </span>
            </div>
          </div>

          <div className="bg-black border border-zinc-800/90 rounded-xl p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                {t.openingPrompt}
              </p>
              <span className="text-xs font-mono text-zinc-400">
                {currentSession.counterpartRole}
              </span>
            </div>
            <p className="text-sm md:text-base text-zinc-200 leading-relaxed pt-1">
              &ldquo;{currentSession.openingLineEn}&rdquo;
            </p>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleToggleCall}
              className={`px-6 py-3 rounded-lg text-sm font-medium tracking-wide transition cursor-pointer ${
                isCallActive
                  ? "bg-zinc-900 text-white border border-zinc-600 hover:bg-zinc-800"
                  : "bg-white text-black hover:bg-zinc-200"
              }`}
            >
              {isCallActive ? t.endSession : t.startSession}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}