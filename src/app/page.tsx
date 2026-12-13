"use client";

import { useState, useEffect, useRef } from "react";

type UiLang = "es" | "en";
type RoleId = "bdr" | "csm";
type ModeId = "interview" | "mock_call";

type Message = {
  sender: "ai" | "user";
  text: string;
  timestamp: string;
};

type SessionConfig = {
  title: { es: string; en: string };
  description: { es: string; en: string };
  counterpartRole: string;
  openingLineEn: string;
  followUpsEn: string[];
  keywords: string[];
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
        followUpsEn: [
          "Fair enough. Let's say that VP replies 'We already have a vendor for this.' How do you pivot without sounding pushy?",
          "Got it. Looking at your past numbers, how did you manage your daily activity volume to consistently hit quota?",
          "That makes sense. Appreciate the clarity—that wraps up my questions for this scenario.",
        ],
        keywords: ["quota", "value", "pain", "discovery", "meeting", "metrics", "follow"],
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
        followUpsEn: [
          "Okay, I'll give you 20 seconds. We're pretty locked into our current workflow—why should I care right now?",
          "Hmm, reducing manual bottlenecks is actually on our Q3 radar. What does a quick look at this involve?",
          "Alright, I'm open to a brief 15-minute intro next Tuesday morning. Send over an invite.",
        ],
        keywords: ["seconds", "help", "reduce", "save", "team", "calendar", "tuesday", "brief"],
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
        followUpsEn: [
          "Interesting approach. Once you stabilized their usage, how did you introduce an expansion conversation without breaking trust?",
          "And if the executive sponsor goes dark 60 days before renewal, what is your escalation playbook?",
          "Solid framework. Thanks for walking me through that—we can wrap up this simulation here.",
        ],
        keywords: ["adoption", "stakeholder", "roi", "onboarding", "usage", "renewal", "value"],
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
        followUpsEn: [
          "I hear you, but half of our regional managers still haven't adopted the reporting module. How do we fix that fast?",
          "If we can get those managers trained this week and pull a clear ROI summary for my VP, that would help a lot.",
          "Sounds like a plan. Put those training slots on my calendar and let's review the numbers on Friday.",
        ],
        keywords: ["understand", "roi", "training", "team", "goals", "friday", "plan", "support"],
      },
    },
  },
];

const UI_TEXT = {
  es: {
    brand: "CABINA DE ENTRENAMIENTO EJECUTIVO",
    title: "Simulador de Voz BDR & CSM",
    subtitle:
      "Selecciona el rol y el formato. Practica tus respuestas en inglés frente a la contraparte US y recibe feedback inmediato.",
    langLabel: "Idioma",
    step1: "01 · Selecciona el rol",
    step2: "02 · Selecciona el formato de sesión",
    modeInterview: "Interview",
    modeInterviewSub: "Entrevista con reclutador / líder US",
    modeMockCall: "Mock Call",
    modeMockCallSub: "Llamada real simulada con prospecto o cliente US",
    activeSession: "Sesión configurada",
    status: "Estado",
    inCall: "En sesión",
    ready: "En espera",
    startSession: "Iniciar sesión",
    endSession: "Finalizar y evaluar",
    resetSession: "Nueva práctica",
    transcriptTitle: "Transcripción en vivo (US English)",
    inputPlaceholder: "Escribe tu respuesta en inglés como si estuvieras hablando...",
    sendBtn: "Responder",
    youLabel: "Tú (Agente)",
    aiTyping: "Contraparte US respondiendo...",
    feedbackTitle: "Resumen de desempeño (Simulación)",
    turnsLabel: "Turnos completados",
    durationLabel: "Duración",
    clarityLabel: "Impacto / Palabras clave",
    feedbackNoteStrong:
      "Buen ritmo y vocabulario orientado a valor y acción. Listo para llevar este flujo a voz real con Retell AI.",
    feedbackNoteImprove:
      "Intenta estructurar respuestas más concretas enfocadas en valor, métricas o siguientes pasos claros (next steps).",
  },
  en: {
    brand: "EXECUTIVE VOICE TRAINING STUDIO",
    title: "BDR & CSM Voice Simulator",
    subtitle:
      "Select your track and format. Practice your responses in English against a US counterpart and get instant feedback.",
    langLabel: "Language",
    step1: "01 · Select role track",
    step2: "02 · Select session format",
    modeInterview: "Interview",
    modeInterviewSub: "Live interview with a US hiring manager",
    modeMockCall: "Mock Call",
    modeMockCallSub: "Simulated live call with a US prospect or client",
    activeSession: "Configured session",
    status: "Status",
    inCall: "Live session",
    ready: "Standby",
    startSession: "Start session",
    endSession: "End & evaluate",
    resetSession: "New practice",
    transcriptTitle: "Live Transcript (US English)",
    inputPlaceholder: "Type your response in English as if speaking live...",
    sendBtn: "Reply",
    youLabel: "You (Agent)",
    aiTyping: "US counterpart responding...",
    feedbackTitle: "Performance Summary (Simulation)",
    turnsLabel: "Turns completed",
    durationLabel: "Duration",
    clarityLabel: "Impact / Keywords",
    feedbackNoteStrong:
      "Strong pacing and value-driven vocabulary. Ready to take this exact flow into live voice with Retell AI.",
    feedbackNoteImprove:
      "Try structuring tighter responses anchored on business value, metrics, or clear next steps.",
  },
} as const;

export default function VoiceTrainerHome() {
  const [uiLang, setUiLang] = useState<UiLang>("es");
  const [selectedRole, setSelectedRole] = useState<RoleId>("bdr");
  const [selectedMode, setSelectedMode] = useState<ModeId>("interview");

  const [isCallActive, setIsCallActive] = useState<boolean>(false);
  const [seconds, setSeconds] = useState<number>(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState<string>("");
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [showSummary, setShowSummary] = useState<boolean>(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const t = UI_TEXT[uiLang];
  const currentRole =
    ROLE_TRACKS.find((role) => role.id === selectedRole) ?? ROLE_TRACKS[0];
  const currentSession = currentRole.modes[selectedMode];

  // Temporizador real durante la sesión
  useEffect(() => {
    if (!isCallActive) return;
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isCallActive]);

  // Auto-scroll al último mensaje
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAiThinking]);

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60)
      .toString()
      .padStart(2, "0");
    const secs = (totalSeconds % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const handleStartSession = () => {
    setShowSummary(false);
    setSeconds(0);
    setUserInput("");
    setIsCallActive(true);
    setMessages([
      {
        sender: "ai",
        text: currentSession.openingLineEn,
        timestamp: "00:00",
      },
    ]);
  };

  const handleEndSession = () => {
    setIsCallActive(false);
    setIsAiThinking(false);
    setShowSummary(true);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = userInput.trim();
    if (!trimmed || !isCallActive || isAiThinking) return;

    const currentStamp = formatTime(seconds);
    const updatedMessages: Message[] = [
      ...messages,
      { sender: "user", text: trimmed, timestamp: currentStamp },
    ];

    setMessages(updatedMessages);
    setUserInput("");
    setIsAiThinking(true);

    // Calcular turno actual del usuario para elegir la siguiente respuesta simulada
    const userTurnCount = updatedMessages.filter((m) => m.sender === "user").length;
    const nextAiLine =
      currentSession.followUpsEn[
        Math.min(userTurnCount - 1, currentSession.followUpsEn.length - 1)
      ];

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: nextAiLine,
          timestamp: formatTime(seconds + 1),
        },
      ]);
      setIsAiThinking(false);
    }, 850);
  };

  // Cálculo simple de evaluación para el resumen final
  const userResponses = messages.filter((m) => m.sender === "user");
  const combinedUserText = userResponses.map((m) => m.text.toLowerCase()).join(" ");
  const matchedKeywords = currentSession.keywords.filter((kw) =>
    combinedUserText.includes(kw)
  );
  const isStrongPerformance =
    userResponses.length >= 2 && matchedKeywords.length >= 2;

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
                  onClick={() => {
                    setSelectedRole(role.id);
                    setShowSummary(false);
                    setMessages([]);
                  }}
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
              onClick={() => {
                setSelectedMode("interview");
                setShowSummary(false);
                setMessages([]);
              }}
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
              onClick={() => {
                setSelectedMode("mock_call");
                setShowSummary(false);
                setMessages([]);
              }}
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
                {isCallActive ? `${t.inCall} · ${formatTime(seconds)}` : t.ready}
              </span>
            </div>
          </div>

          {/* Vista previa antes de iniciar o Transcripción en vivo */}
          {!isCallActive && messages.length === 0 ? (
            <div className="bg-black border border-zinc-800/90 rounded-xl p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                  {currentSession.counterpartRole}
                </p>
                <span className="text-xs font-mono text-zinc-500">US English</span>
              </div>
              <p className="text-sm md:text-base text-zinc-300 leading-relaxed pt-1">
                &ldquo;{currentSession.openingLineEn}&rdquo;
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                  {t.transcriptTitle}
                </span>
                <span className="text-xs font-mono text-zinc-500">
                  {currentSession.counterpartRole}
                </span>
              </div>

              <div className="bg-black border border-zinc-800/90 rounded-xl p-4 md:p-5 max-h-80 overflow-y-auto space-y-4">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${
                      msg.sender === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-mono text-zinc-500">
                        {msg.sender === "user"
                          ? t.youLabel
                          : currentSession.counterpartRole.split("·")[0].trim()}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-600">
                        {msg.timestamp}
                      </span>
                    </div>
                    <div
                      className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                        msg.sender === "user"
                          ? "bg-white text-black font-medium"
                          : "bg-zinc-900 text-zinc-200 border border-zinc-800"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}

                {isAiThinking && (
                  <p className="text-xs font-mono text-zinc-500 animate-pulse">
                    {t.aiTyping}
                  </p>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Caja de respuesta del agente mientras la llamada está activa */}
              {isCallActive && (
                <form onSubmit={handleSendMessage} className="flex gap-3 pt-1">
                  <input
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    placeholder={t.inputPlaceholder}
                    className="flex-1 bg-black border border-zinc-700 focus:border-white rounded-lg px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition"
                  />
                  <button
                    type="submit"
                    disabled={!userInput.trim() || isAiThinking}
                    className="px-5 py-3 rounded-lg bg-white text-black text-sm font-medium hover:bg-zinc-200 transition disabled:opacity-40 cursor-pointer"
                  >
                    {t.sendBtn}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Resumen de evaluación al finalizar */}
          {showSummary && (
            <div className="bg-zinc-900/70 border border-zinc-700 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
                  {t.feedbackTitle}
                </h4>
                <span className="text-xs font-mono text-zinc-400">
                  {currentRole.code} · {selectedMode.toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-black border border-zinc-800 rounded-lg p-3">
                  <span className="text-[11px] text-zinc-500 block">
                    {t.turnsLabel}
                  </span>
                  <span className="text-lg font-mono text-white mt-0.5 block">
                    {userResponses.length}
                  </span>
                </div>
                <div className="bg-black border border-zinc-800 rounded-lg p-3">
                  <span className="text-[11px] text-zinc-500 block">
                    {t.durationLabel}
                  </span>
                  <span className="text-lg font-mono text-white mt-0.5 block">
                    {formatTime(seconds)}
                  </span>
                </div>
                <div className="bg-black border border-zinc-800 rounded-lg p-3">
                  <span className="text-[11px] text-zinc-500 block">
                    {t.clarityLabel}
                  </span>
                  <span className="text-lg font-mono text-white mt-0.5 block">
                    {matchedKeywords.length}/{currentSession.keywords.length}
                  </span>
                </div>
              </div>

              <p className="text-sm text-zinc-300 leading-relaxed">
                {isStrongPerformance ? t.feedbackNoteStrong : t.feedbackNoteImprove}
              </p>
            </div>
          )}

          {/* Botones de control de sesión */}
          <div className="flex items-center justify-between pt-2">
            {!isCallActive ? (
              <button
                type="button"
                onClick={handleStartSession}
                className="px-6 py-3 rounded-lg text-sm font-medium tracking-wide bg-white text-black hover:bg-zinc-200 transition cursor-pointer"
              >
                {showSummary ? t.resetSession : t.startSession}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEndSession}
                className="px-6 py-3 rounded-lg text-sm font-medium tracking-wide bg-zinc-900 text-white border border-zinc-600 hover:bg-zinc-800 transition cursor-pointer"
              >
                {t.endSession}
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}