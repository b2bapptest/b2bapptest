"use client";

import { useState, useEffect, useRef } from "react";

type UiLang = "es" | "en";
type RoleId = "bdr" | "csm";
type LevelId = "bpo_to_b2b" | "role_specific";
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
  actionKeywords: string[];
  empathyKeywords: string[];
  sampleStrongReplyEn: string;
};

type RoleTrack = {
  id: RoleId;
  code: string;
  name: { es: string; en: string };
  summary: { es: string; en: string };
  levels: Record<LevelId, Record<ModeId, SessionConfig>>;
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
    levels: {
      bpo_to_b2b: {
        interview: {
          title: {
            es: "BPO -> B2B · Entrevista BDR",
            en: "BPO -> B2B · BDR Interview",
          },
          description: {
            es: "Cómo traducir experiencia en BPO, métricas y manejo de objeciones hacia prospección B2B en EE. UU.",
            en: "Translating BPO background, metrics, and objection handling into US B2B outbound prospecting.",
          },
          counterpartRole: "Sales Manager · US B2B Team",
          openingLineEn:
            "I see you have a strong BPO background. How does your experience handling high-volume calls or objections translate into outbound B2B prospecting for US companies?",
          followUpsEn: [
            "A common trap coming from BPO is sounding too scripted on cold calls. How do you keep your tone conversational and peer-to-peer with a US decision-maker?",
            "In B2B outbound, you're often starting from zero instead of inbound queues. How do you stay disciplined with daily outreach and follow-ups?",
            "Makes sense. That gives me a clear picture of how you plan to make the jump—we can wrap here.",
          ],
          keywords: ["outbound", "b2b", "metrics", "follow-up", "discovery", "value", "conversational", "pipeline"],
          actionKeywords: ["book", "discovery", "follow up", "next step", "calendar", "test", "research"],
          empathyKeywords: ["fair", "makes sense", "totally", "understand", "respect"],
          sampleStrongReplyEn:
            "My BPO background built strong call stamina, fast objection handling, and metric discipline—now I pair that with business-pain discovery and clear next steps to book B2B meetings.",
        },
        mock_call: {
          title: {
            es: "BPO -> B2B · Mock Call BDR",
            en: "BPO -> B2B · BDR Mock Call",
          },
          description: {
            es: "Llamada en frío B2B evitando tono de call center tradicional y enfocándote en relevancia de negocio.",
            en: "B2B cold call avoiding a traditional call-center tone and focusing on business relevance.",
          },
          counterpartRole: "Operations Director · US Mid-Market",
          openingLineEn:
            "Hello? Look, if you're reading off a script or trying to sell me a consumer plan, I'm going to let you go right now.",
          followUpsEn: [
            "Okay, you don't sound like a typical script. Still, my team already handles its own scheduling—why would we talk to you?",
            "We do lose time coordinating across shifts. What would a quick 15-minute intro actually cover?",
            "Fair enough. Let's put a brief 15-minute slot on Thursday morning and see if there's a fit.",
          ],
          keywords: ["b2b", "team", "time", "workflow", "15-minute", "calendar", "value", "relevant"],
          actionKeywords: ["15-minute", "calendar", "thursday", "book", "intro", "schedule", "send invite"],
          empathyKeywords: ["fair enough", "totally get it", "makes sense", "no script", "respect"],
          sampleStrongReplyEn:
            "No script here—I'm calling on the B2B side for teams managing multi-shift coordination. If cutting scheduling friction matters to you, can we test a quick 15-minute call on Thursday?",
        },
      },
      role_specific: {
        interview: {
          title: {
            es: "Role-Specific · Entrevista BDR Avanzada",
            en: "Role-Specific · Advanced BDR Interview",
          },
          description: {
            es: "Secuencias multicanal, calificación BANT/MEDDIC, desbloqueo de VPs y ejecución de cuota.",
            en: "Multi-channel sequences, qualification frameworks, unlocking VPs, and quota execution.",
          },
          counterpartRole: "VP of Sales · US Tech Company",
          openingLineEn:
            "Since you already know the BDR seat, walk me through how you structure a cold outreach sequence and handle an immediate brush-off from a VP-level prospect.",
          followUpsEn: [
            "Suppose that VP replies 'We already have a vendor for this.' How do you pivot into a sharp contrast question without sounding pushy?",
            "Looking at your past quota attainment, what broke down most often in your funnel and how did you fix it?",
            "Solid breakdown. Appreciate how specific your answers are—that wraps up this round.",
          ],
          keywords: ["sequence", "quota", "pain", "discovery", "vendor", "pipeline", "conversion", "outreach"],
          actionKeywords: ["book", "calendar", "discovery", "next step", "follow up", "pilot", "intro"],
          empathyKeywords: ["fair", "makes sense", "totally", "understand", "respect"],
          sampleStrongReplyEn:
            "I run short multi-touch sequences tied to trigger events, acknowledge their current setup, ask where it falls short on speed or visibility, and push for a focused discovery call.",
        },
        mock_call: {
          title: {
            es: "Role-Specific · Mock Call BDR (Cold / Discovery)",
            en: "Role-Specific · BDR Mock Call (Cold / Discovery)",
          },
          description: {
            es: "Llamada en frío con prospecto US ocupado: gana 30 segundos, detecta dolor y agenda reunión.",
            en: "Cold call with a busy US prospect: earn 30 seconds, uncover pain, and book a meeting.",
          },
          counterpartRole: "Director of Operations · US Prospect",
          openingLineEn:
            "Hi, you caught me right between meetings. Who is this and what is this regarding?",
          followUpsEn: [
            "Okay, I'll give you 20 seconds. We're pretty locked into our current workflow—why should I care right now?",
            "Hmm, reducing manual bottlenecks is actually on our Q3 radar. What does a quick look at this involve?",
            "Alright, I'm open to a brief 15-minute intro next Tuesday morning. Send over an invite.",
          ],
          keywords: ["seconds", "bottlenecks", "workflow", "team", "calendar", "tuesday", "15-minute", "value"],
          actionKeywords: ["15-minute", "calendar", "invite", "tuesday", "book", "quick look", "intro"],
          empathyKeywords: ["totally get it", "right between", "keep it brief", "fair enough"],
          sampleStrongReplyEn:
            "Totally get you're between meetings—I'll keep it to 20 seconds. We help operations teams cut manual handoff delays, and if that's on your radar, let's lock a 15-minute slot on Tuesday.",
        },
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
    levels: {
      bpo_to_b2b: {
        interview: {
          title: {
            es: "BPO -> B2B · Entrevista CSM",
            en: "BPO -> B2B · CSM Interview",
          },
          description: {
            es: "Cómo pasar de resolución reactiva o retención en BPO a gestión proactiva de cuentas B2B.",
            en: "Transitioning from reactive support or BPO retention into proactive B2B account management.",
          },
          counterpartRole: "Director of Customer Success · US B2B",
          openingLineEn:
            "Coming from BPO, you're used to solving issues fast. How do you shift from reactive ticket or call resolution to proactive B2B account growth and retention?",
          followUpsEn: [
            "In B2B, a happy user doesn't always equal a renewed contract if the economic buyer doesn't see ROI. How do you engage leadership early?",
            "How do you handle a client who treats Customer Success like free tech support instead of a strategic partner?",
            "Great perspective on making that transition—we can wrap up here.",
          ],
          keywords: ["proactive", "roi", "adoption", "stakeholder", "renewal", "value", "onboarding", "churn"],
          actionKeywords: ["action plan", "check-in", "align", "review", "roadmap", "next step"],
          empathyKeywords: ["understand", "makes sense", "fair", "appreciate", "listen"],
          sampleStrongReplyEn:
            "I use my BPO problem-solving speed to clear blockers fast, then pair it with proactive adoption milestones and ROI check-ins tied to the client's renewal goals.",
        },
        mock_call: {
          title: {
            es: "BPO -> B2B · Mock Call CSM",
            en: "BPO -> B2B · CSM Mock Call",
          },
          description: {
            es: "Llamada con cliente B2B en EE. UU. que ve el servicio como soporte básico y duda de su valor.",
            en: "Call with a US B2B client viewing the relationship as basic support and questioning value.",
          },
          counterpartRole: "Account Lead · US Mid-Market Client",
          openingLineEn:
            "Honestly, whenever we reach out it just feels like basic support. I'm not sure why we're paying for an ongoing account relationship.",
          followUpsEn: [
            "Our team logs in occasionally, sure, but nobody has shown us how to tie this to our quarterly targets.",
            "If we map out two clear goals for next month and track them together, I'd be willing to give that a shot.",
            "Sounds practical. Send the summary and let's review progress next week.",
          ],
          keywords: ["value", "goals", "targets", "plan", "adoption", "review", "support", "next week"],
          actionKeywords: ["summary", "next week", "plan", "session", "review", "calendar", "align"],
          empathyKeywords: ["hear you", "fair point", "makes sense", "appreciate your honesty"],
          sampleStrongReplyEn:
            "That's a fair point—you should get strategic value, not just ticket help. Let's set two clear targets for next month, send a quick summary, and review progress next week.",
        },
      },
      role_specific: {
        interview: {
          title: {
            es: "Role-Specific · Entrevista CSM Avanzada",
            en: "Role-Specific · Advanced CSM Interview",
          },
          description: {
            es: "Cuentas en riesgo, multithreading con stakeholders, expansión y playbooks de renovación.",
            en: "At-risk accounts, stakeholder multithreading, expansion, and renewal playbooks.",
          },
          counterpartRole: "Head of Customer Success · US SaaS",
          openingLineEn:
            "Tell me about a time an enterprise client threatened to churn due to low adoption. How did you turn that account around?",
          followUpsEn: [
            "Once you stabilized their usage, how did you introduce an expansion conversation without breaking trust?",
            "And if the executive sponsor goes dark 60 days before renewal, what is your escalation playbook?",
            "Solid framework. Thanks for walking me through that—we can wrap up this simulation here.",
          ],
          keywords: ["adoption", "stakeholder", "roi", "churn", "renewal", "expansion", "playbook", "usage"],
          actionKeywords: ["action plan", "qbr", "health check", "enablement", "align", "check-in"],
          empathyKeywords: ["understand", "makes sense", "fair", "prioritize", "aligned"],
          sampleStrongReplyEn:
            "I diagnose adoption gaps with end users and champions, build a 30-day success plan tied to clear KPIs, and tie expansion or renewal directly to proven ROI.",
        },
        mock_call: {
          title: {
            es: "Role-Specific · Mock Call CSM (ROI / Renewal)",
            en: "Role-Specific · CSM Mock Call (ROI / Renewal)",
          },
          description: {
            es: "Llamada con cliente US cuestionando el ROI antes de renovar: estabiliza adopción y define plan.",
            en: "Call with a US client questioning ROI before renewal: stabilize adoption and set a plan.",
          },
          counterpartRole: "Operations Lead · US Enterprise Client",
          openingLineEn:
            "To be transparent, our renewal is next month and my leadership team isn't convinced we're getting enough value to justify the contract.",
          followUpsEn: [
            "I hear you, but half of our regional managers still haven't adopted the reporting module. How do we fix that fast?",
            "If we can get those managers trained this week and pull a clear ROI summary for my VP, that would help a lot.",
            "Sounds like a plan. Put those training slots on my calendar and let's review the numbers on Friday.",
          ],
          keywords: ["roi", "adoption", "training", "team", "friday", "summary", "plan", "value"],
          actionKeywords: ["calendar", "friday", "training", "summary", "session", "review", "plan"],
          empathyKeywords: ["appreciate your honesty", "hear you", "makes complete sense", "fair"],
          sampleStrongReplyEn:
            "I appreciate your candor. Let's run a short manager enablement session this week, share a clear ROI summary for your VP, and review the numbers on Friday.",
        },
      },
    },
  },
];

const UI_TEXT = {
  es: {
    brand: "CABINA DE ENTRENAMIENTO EJECUTIVO",
    title: "Simulador de Voz BDR & CSM",
    subtitle:
      "Elige rol, nivel de experiencia y formato. La interfaz cambia entre ES y EN; la contraparte en EE. UU. siempre habla en inglés.",
    langLabel: "Idioma",
    step1: "01 · Selecciona el rol",
    step2: "02 · Selecciona tu nivel de práctica",
    levelBpoToB2b: "BPO -> B2B Experience",
    levelBpoToB2bSub: "Salto desde BPO/soporte hacia roles B2B en mercado US",
    levelRoleSpecific: "Role-Specific (BDR / CSM)",
    levelRoleSpecificSub: "Escenarios avanzados y específicos del rol comercial o CS",
    step3: "03 · Selecciona el formato de sesión",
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
    feedbackTitle: "Diagnóstico detallado de desempeño",
    scoreLabel: "Puntaje estimado",
    turnsLabel: "Turnos",
    durationLabel: "Duración",
    clarityLabel: "Vocabulario clave",
    criteriaStructure: "Estructura y extensión",
    criteriaNextSteps: "Cierre y siguientes pasos",
    criteriaTone: "Empatía y control",
    strengthsTitle: "Puntos fuertes detectados",
    improvementsTitle: "Qué mejorar en tu próxima ronda",
    modelReplyTitle: "Ejemplo de respuesta sólida (US English)",
    noTurnsWarning:
      "Aún no enviaste respuestas en esta sesión. Haz al menos 1 o 2 turnos para obtener un diagnóstico completo.",
  },
  en: {
    brand: "EXECUTIVE VOICE TRAINING STUDIO",
    title: "BDR & CSM Voice Simulator",
    subtitle:
      "Choose role, experience level, and format. Interface toggles ES/EN; your US counterpart always speaks English.",
    langLabel: "Language",
    step1: "01 · Select role track",
    step2: "02 · Select experience level",
    levelBpoToB2b: "BPO -> B2B Experience",
    levelBpoToB2bSub: "Transitioning from BPO/support into US B2B roles",
    levelRoleSpecific: "Role-Specific (BDR / CSM)",
    levelRoleSpecificSub: "Targeted scenarios for experienced BDRs or CSMs",
    step3: "03 · Select session format",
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
    feedbackTitle: "Detailed Performance Diagnostic",
    scoreLabel: "Estimated score",
    turnsLabel: "Turns",
    durationLabel: "Duration",
    clarityLabel: "Key vocabulary",
    criteriaStructure: "Structure & length",
    criteriaNextSteps: "Closing & next steps",
    criteriaTone: "Empathy & control",
    strengthsTitle: "Detected strengths",
    improvementsTitle: "What to improve next round",
    modelReplyTitle: "Strong reference reply (US English)",
    noTurnsWarning:
      "No replies sent in this session yet. Complete 1 or 2 turns to get a full diagnostic.",
  },
} as const;

export default function VoiceTrainerHome() {
  const [uiLang, setUiLang] = useState<UiLang>("es");
  const [selectedRole, setSelectedRole] = useState<RoleId>("bdr");
  const [selectedLevel, setSelectedLevel] = useState<LevelId>("bpo_to_b2b");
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
  const currentSession = currentRole.levels[selectedLevel][selectedMode];

  const resetSessionState = () => {
    setShowSummary(false);
    setMessages([]);
    setSeconds(0);
    setUserInput("");
  };

  useEffect(() => {
    if (!isCallActive) return;
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isCallActive]);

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

  const userResponses = messages.filter((m) => m.sender === "user");
  const combinedUserText = userResponses.map((m) => m.text.toLowerCase()).join(" ");

  const avgWords =
    userResponses.length > 0
      ? Math.round(
          userResponses.reduce(
            (acc, item) => acc + item.text.trim().split(/\s+/).length,
            0
          ) / userResponses.length
        )
      : 0;

  const matchedKeywords = currentSession.keywords.filter((kw) =>
    combinedUserText.includes(kw)
  );
  const matchedActions = currentSession.actionKeywords.filter((kw) =>
    combinedUserText.includes(kw)
  );
  const matchedEmpathy = currentSession.empathyKeywords.filter((kw) =>
    combinedUserText.includes(kw)
  );

  let score = 0;
  if (userResponses.length > 0) {
    score += Math.min(25, userResponses.length * 10);
    if (avgWords >= 10 && avgWords <= 45) {
      score += 25;
    } else if (avgWords >= 6) {
      score += 15;
    } else {
      score += 5;
    }
    score += Math.min(25, matchedKeywords.length * 8);
    score += Math.min(15, matchedActions.length * 8);
    score += Math.min(10, matchedEmpathy.length * 5);
  }
  score = Math.min(100, score);

  const structureStatus =
    avgWords >= 10 && avgWords <= 45
      ? uiLang === "es"
        ? `Adecuada (~${avgWords} palabras/turno)`
        : `Well-paced (~${avgWords} words/turn)`
      : avgWords === 0
      ? "—"
      : avgWords < 10
      ? uiLang === "es"
        ? `Muy breve (~${avgWords} palabras/turno)`
        : `Too brief (~${avgWords} words/turn)`
      : uiLang === "es"
      ? `Muy extensa (~${avgWords} palabras/turno)`
      : `Too wordy (~${avgWords} words/turn)`;

  const nextStepsStatus =
    matchedActions.length > 0
      ? uiLang === "es"
        ? "Presente (propone acción/paso claro)"
        : "Present (clear action/next step)"
      : uiLang === "es"
      ? "Débil o ausente"
      : "Weak or missing";

  const toneStatus =
    matchedEmpathy.length > 0
      ? uiLang === "es"
        ? "Empático y receptivo"
        : "Empathetic & composed"
      : uiLang === "es"
      ? "Directo (puedes sumar más empatía)"
      : "Direct (add more acknowledgment)";

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (userResponses.length >= 2) {
    strengths.push(
      uiLang === "es"
        ? `Sostuviste ${userResponses.length} turnos de conversación sin cortar antes de tiempo.`
        : `Held ${userResponses.length} conversation turns without ending early.`
    );
  } else if (userResponses.length === 1) {
    improvements.push(
      uiLang === "es"
        ? "Responde al menos 2 o 3 turnos para practicar objeciones y cierre."
        : "Reply across at least 2–3 turns to practice objections and closing."
    );
  }

  if (matchedKeywords.length >= 2) {
    strengths.push(
      uiLang === "es"
        ? `Incorporaste vocabulario clave del nivel (${matchedKeywords.slice(0, 3).join(", ")}).`
        : `Used key domain vocabulary (${matchedKeywords.slice(0, 3).join(", ")}).`
    );
  } else if (userResponses.length > 0) {
    improvements.push(
      uiLang === "es"
        ? `Incluye más términos clave de este escenario, por ejemplo: ${currentSession.keywords.slice(0, 3).join(", ")}.`
        : `Include more scenario keywords, such as: ${currentSession.keywords.slice(0, 3).join(", ")}.`
    );
  }

  if (matchedActions.length > 0) {
    strengths.push(
      uiLang === "es"
        ? "Planteaste acciones concretas o siguientes pasos."
        : "Proposed concrete actions or next steps."
    );
  } else if (userResponses.length > 0) {
    improvements.push(
      uiLang === "es"
        ? "Cierra tus respuestas con un siguiente paso claro (ej. agendar llamada breve, plan de acción o revisión)."
        : "Close with a clear next step (e.g., booking a brief call, action plan, or follow-up)."
    );
  }

  if (avgWords > 0 && (avgWords < 10 || avgWords > 45)) {
    improvements.push(
      uiLang === "es"
        ? avgWords < 10
          ? "Amplía un poco tus respuestas (idealmente 12 a 35 palabras) dando contexto y resultado."
          : "Resume más: en llamadas o entrevistas US las respuestas cortas y al grano suelen funcionar mejor."
        : avgWords < 10
        ? "Expand slightly (ideally 12–35 words) to state context and outcome."
        : "Tighten your replies: concise, punchy answers land better in US calls and interviews."
    );
  }

  const levelBadge =
    selectedLevel === "bpo_to_b2b" ? "BPO -> B2B" : "ROLE-SPECIFIC";

  return (
    <main className="min-h-screen bg-black text-zinc-100 px-6 py-10 md:px-12 selection:bg-white selection:text-black">
      <div className="max-w-4xl mx-auto space-y-10">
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
                    resetSessionState();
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

        <section className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
            {t.step2}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              disabled={isCallActive}
              onClick={() => {
                setSelectedLevel("bpo_to_b2b");
                resetSessionState();
              }}
              className={`text-left p-5 rounded-xl border transition cursor-pointer ${
                selectedLevel === "bpo_to_b2b"
                  ? "border-white bg-zinc-900/90"
                  : "border-zinc-800/80 bg-zinc-950 hover:border-zinc-600"
              } disabled:opacity-50`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white tracking-wide">
                  {t.levelBpoToB2b}
                </span>
                <span className="text-[11px] font-mono text-zinc-400">
                  LVL · 01
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1.5">
                {t.levelBpoToB2bSub}
              </p>
            </button>

            <button
              type="button"
              disabled={isCallActive}
              onClick={() => {
                setSelectedLevel("role_specific");
                resetSessionState();
              }}
              className={`text-left p-5 rounded-xl border transition cursor-pointer ${
                selectedLevel === "role_specific"
                  ? "border-white bg-zinc-900/90"
                  : "border-zinc-800/80 bg-zinc-950 hover:border-zinc-600"
              } disabled:opacity-50`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white tracking-wide">
                  {t.levelRoleSpecific}
                </span>
                <span className="text-[11px] font-mono text-zinc-400">
                  LVL · 02
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1.5">
                {t.levelRoleSpecificSub}
              </p>
            </button>
          </div>
        </section>

        <section className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
            {t.step3}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              disabled={isCallActive}
              onClick={() => {
                setSelectedMode("interview");
                resetSessionState();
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
                resetSessionState();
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

        <section className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800/80 pb-5">
            <div className="space-y-1">
              <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                {t.activeSession} · {currentRole.code} · {levelBadge}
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

          {showSummary && (
            <div className="bg-zinc-900/70 border border-zinc-700 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
                  {t.feedbackTitle}
                </h4>
                <span className="text-xs font-mono text-zinc-400">
                  {currentRole.code} · {levelBadge} · {selectedMode.toUpperCase()}
                </span>
              </div>

              {userResponses.length === 0 ? (
                <p className="text-sm text-zinc-400">{t.noTurnsWarning}</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="bg-black border border-zinc-800 rounded-xl p-3">
                      <span className="text-[11px] text-zinc-500 block">
                        {t.scoreLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-0.5 block">
                        {score}/100
                      </span>
                    </div>
                    <div className="bg-black border border-zinc-800 rounded-xl p-3">
                      <span className="text-[11px] text-zinc-500 block">
                        {t.turnsLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-0.5 block">
                        {userResponses.length}
                      </span>
                    </div>
                    <div className="bg-black border border-zinc-800 rounded-xl p-3">
                      <span className="text-[11px] text-zinc-500 block">
                        {t.durationLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-0.5 block">
                        {formatTime(seconds)}
                      </span>
                    </div>
                    <div className="bg-black border border-zinc-800 rounded-xl p-3">
                      <span className="text-[11px] text-zinc-500 block">
                        {t.clarityLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-0.5 block">
                        {matchedKeywords.length}/{currentSession.keywords.length}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="bg-black/70 border border-zinc-800/80 rounded-xl p-3.5">
                      <span className="text-zinc-500 block mb-1">
                        {t.criteriaStructure}
                      </span>
                      <span className="text-zinc-200 font-medium">
                        {structureStatus}
                      </span>
                    </div>
                    <div className="bg-black/70 border border-zinc-800/80 rounded-xl p-3.5">
                      <span className="text-zinc-500 block mb-1">
                        {t.criteriaNextSteps}
                      </span>
                      <span className="text-zinc-200 font-medium">
                        {nextStepsStatus}
                      </span>
                    </div>
                    <div className="bg-black/70 border border-zinc-800/80 rounded-xl p-3.5">
                      <span className="text-zinc-500 block mb-1">
                        {t.criteriaTone}
                      </span>
                      <span className="text-zinc-200 font-medium">
                        {toneStatus}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {strengths.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium uppercase tracking-wider text-zinc-300">
                          {t.strengthsTitle}
                        </p>
                        <ul className="space-y-1.5 text-xs text-zinc-400 list-disc list-inside">
                          {strengths.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {improvements.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium uppercase tracking-wider text-zinc-300">
                          {t.improvementsTitle}
                        </p>
                        <ul className="space-y-1.5 text-xs text-zinc-400 list-disc list-inside">
                          {improvements.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="bg-black border border-zinc-800 rounded-xl p-4 space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                  {t.modelReplyTitle}
                </p>
                <p className="text-xs md:text-sm text-zinc-300 leading-relaxed">
                  &ldquo;{currentSession.sampleStrongReplyEn}&rdquo;
                </p>
              </div>
            </div>
          )}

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