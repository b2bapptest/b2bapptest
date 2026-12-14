"use client";

import { useState, useEffect, useRef } from "react";

type UiLang = "es" | "en";
type RoleId = "bdr" | "csm";
type LevelId = "bpo_to_b2b" | "role_specific";
type ModeId = "interview" | "mock_call";
type NicheId = "general" | "freight" | "moving" | "beauty" | "saas";

type Message = {
  sender: "ai" | "user";
  text: string;
  timestamp: string;
};

type TurnCoachingHint = {
  techniqueName: string;
  objective: { es: string; en: string };
  guidingQuestion: { es: string; en: string };
};

type SessionConfig = {
  title: { es: string; en: string };
  description: { es: string; en: string };
  counterpartRole: string;
  openingLineEn: string;
  openingPoolEn?: string[];
  followUpsEn: string[];
  followUpPoolEn?: string[];
  interviewWrapUpEn?: string;
  turnHints: TurnCoachingHint[];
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

type NicheMeta = {
  id: NicheId;
  label: { es: string; en: string };
  pitchContextEn: string;
  reason: { es: string; en: string };
  tip: { es: string; en: string };
  keywords: string[];
};

type SessionRecord = {
  id: string;
  roleCode: string;
  levelLabel: string;
  niche: NicheId;
  mode: ModeId;
  score: number;
  turns: number;
  duration: string;
  createdAt: string;
};

type TailoredCoachingReport = {
  overallDiagnosis: string;
  strengths: string[];
  weaknesses: string[];
  extraRecommendations: string[];
  upgradedExampleEn: string;
  source?: "openai" | "adaptive_coach";
};

type SpeechRecognitionAlternativeLike = {
  transcript: string;
};

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
};

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

const STORAGE_KEY = "bdr_csm_voice_trainer_history_v2";
const INTERVIEW_MAX_USER_QUESTIONS = 2;

const WAVE_BAR_HEIGHTS = [
  22, 44, 68, 38, 82, 56, 32, 88, 50, 66, 36, 78, 54, 28, 72, 46, 80, 40, 62, 30,
  60, 42, 74, 26,
];

const NICHE_OPTIONS: NicheMeta[] = [
  {
    id: "general",
    label: { es: "General B2B (US)", en: "General B2B (US)" },
    pitchContextEn: "general US B2B outreach and qualification",
    reason: {
      es: "Buen punto de partida neutro para entrenar tono consultivo, descubrimiento y cierre sin amarrarte a un solo sector.",
      en: "Clean baseline to train consultative tone, discovery, and next steps across US B2B buyers.",
    },
    tip: {
      es: "Conecta siempre tu experiencia previa con cómo reduces fricción operativa o ganas tiempo para el comprador.",
      en: "Tie past experience directly to cutting buyer friction or saving decision-makers time.",
    },
    keywords: ["sales", "b2b", "client", "account", "call", "team"],
  },
  {
    id: "freight",
    label: { es: "Freight & Logistics", en: "Freight & Logistics" },
    pitchContextEn: "freight brokerage, dispatch, and supply chain logistics",
    reason: {
      es: "Ideal si vienes de ritmo alto, llamadas rápidas, negociación o resolución bajo presión: dispatchers y shippers valoran agilidad y cumplimiento.",
      en: "Strong fit if you handle high pace, direct calls, and real-time problem solving—dispatchers and shippers prize speed and reliability.",
    },
    tip: {
      es: "Evita rodeos: en carga y logística importa rapidez de respuesta, claridad de tarifas/tiempos y confiabilidad en incidencias.",
      en: "Skip fluff: in freight and logistics, speed, lane/ETA clarity, and calm issue resolution win trust.",
    },
    keywords: ["freight", "logistics", "dispatch", "shipping", "supply", "carrier", "fleet", "route"],
  },
  {
    id: "moving",
    label: { es: "Moving & Local B2B", en: "Moving & Local B2B" },
    pitchContextEn: "moving companies, relocation, and commercial/local service accounts",
    reason: {
      es: "Encaja muy bien con perfiles de atención directa, cotización y seguimiento cercano donde generar confianza en segundos es clave.",
      en: "Fits consultative communicators and high-trust closers—earning confidence fast drives quotes, bookings, and repeat referrals.",
    },
    tip: {
      es: "Valida la urgencia y el temor a imprevistos o sobrecostos antes de hablar de precios o disponibilidad.",
      en: "Acknowledge urgency and fear of delays or hidden costs before talking pricing or slots.",
    },
    keywords: ["moving", "relocation", "storage", "local", "service", "quote", "booking"],
  },
  {
    id: "beauty",
    label: { es: "Beauty, Makeup & CPG", en: "Beauty, Makeup & CPG" },
    pitchContextEn: "beauty, cosmetics, salon/retail distribution, and CPG wholesale",
    reason: {
      es: "Conecta con perfiles orientados a relación, estética/tendencia, muestras/pruebas y seguimiento constante con dueños de marca o salones.",
      en: "Suits relationship-driven communicators who excel at rapport, product fit, samples/trials, and steady follow-up.",
    },
    tip: {
      es: "En belleza y consumo B2B, muestra curiosidad por su catálogo, margen y rotación antes de empujar un pedido.",
      en: "In beauty and CPG B2B, show curiosity about margin, sell-through, and brand fit before pushing an order.",
    },
    keywords: ["beauty", "makeup", "cosmetics", "skincare", "salon", "retail", "brand", "cpg"],
  },
  {
    id: "saas",
    label: { es: "B2B SaaS & Tech", en: "B2B SaaS & Tech" },
    pitchContextEn: "B2B software, workflow automation, and pipeline generation",
    reason: {
      es: "Fuerte encaje si disfrutas diagnosticar procesos, hablar de métricas/eficiencia y construir secuencia multicanal estructurada.",
      en: "Great fit if you like diagnosing workflows, speaking in efficiency metrics, and running structured multi-touch outreach.",
    },
    tip: {
      es: "Enfócate en el costo de no cambiar (status quo) y en agendar una discovery corta con foco en dolor real.",
      en: "Highlight the cost of status quo and aim for a tight discovery call around real workflow pain.",
    },
    keywords: ["saas", "software", "crm", "hubspot", "salesforce", "pipeline", "tech", "lead", "sdr", "bdr"],
  },
];

function recommendNicheFromText(text: string): NicheId {
  const normalized = text.toLowerCase();
  if (!normalized.trim()) return "general";

  let bestId: NicheId = "general";
  let bestScore = 0;

  for (const item of NICHE_OPTIONS) {
    if (item.id === "general") continue;
    let score = 0;
    for (const kw of item.keywords) {
      if (normalized.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = item.id;
    }
  }
  return bestId;
}

function pickRandomItem(pool: string[], fallback: string): string {
  if (!pool || pool.length === 0) return fallback;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx] || fallback;
}

function pickRandomPair(pool: string[], count: number): string[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

const ROLE_TRACKS: RoleTrack[] = [
  {
    id: "bdr",
    code: "BDR",
    name: {
      es: "Business Development Representative",
      en: "Business Development Representative",
    },
    summary: {
      es: "Prospeccion outbound, calificacion de leads y manejo de objeciones comerciales en mercado US.",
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
            es: "Preguntas rotativas reales de entrevista BDR: 2 respuestas del candidato + cierre rápido y evaluación.",
            en: "Rotating real-world BDR interview questions: 2 candidate answers + quick wrap-up and evaluation.",
          },
          counterpartRole: "Sales Manager · US B2B Team",
          openingLineEn:
            "I see you have a BPO background. How does your experience handling live calls or objections translate into outbound B2B prospecting for US companies?",
          openingPoolEn: [
            "I see you have a BPO background. How does your experience handling live calls or objections translate into outbound B2B prospecting for US companies?",
            "In call centers, calls or tickets come to you. Outbound B2B is self-driven—how do you structure your day when nobody is feeding you the next lead?",
            "Cold outbound means hearing 'not interested' or getting brushed off often. Tell me about a time you stayed composed under pushback and kept the conversation moving.",
            "Before pitching anything on a B2B call, what are you trying to uncover in the first 60 seconds so you don't waste a busy buyer's time?",
          ],
          followUpsEn: [
            "A common trap coming from BPO is sounding scripted. How do you keep your tone conversational and peer-to-peer with a US buyer?",
            "What metrics or habits from your past roles are you most proud of, and how do they help you book qualified B2B meetings?",
          ],
          followUpPoolEn: [
            "A common trap coming from BPO is sounding scripted. How do you keep your tone conversational and peer-to-peer with a US buyer?",
            "If a prospect says 'We already have a provider' right away, how do you respond without sounding defensive or pushy?",
            "How do you handle follow-ups when a busy decision-maker goes quiet after an initial touchpoint?",
            "What metric or habit from your previous experience shows you can stay consistent week after week?",
          ],
          interviewWrapUpEn:
            "Quick wrap-up: I've got strong signal from those two answers on how you translate your background into B2B outreach. Hit End & evaluate whenever you're ready for your detailed coaching report.",
          turnHints: [
            {
              techniqueName: "CAR Bridge + Peer Tone",
              objective: {
                es: "Conectar tu experiencia previa con descubrimiento de dolor B2B y tono natural.",
                en: "Bridge prior experience to B2B pain discovery with a natural, peer-level tone.",
              },
              guidingQuestion: {
                es: "¿Qué hábito ya dominas y cómo ayuda a abrir conversaciones reales en B2B?",
                en: "Which habit do you already own, and how does it open real B2B conversations?",
              },
            },
            {
              techniqueName: "Pushback Composure & Next Step",
              objective: {
                es: "Mostrar calma ante objeciones y enfoque en agendar o dar seguimiento claro.",
                en: "Show composure on pushback and focus on a clear next step or follow-up.",
              },
              guidingQuestion: {
                es: "¿Cómo mantienes la calma y propones el siguiente paso sin sonar a guion?",
                en: "How do you stay calm and propose a clear next step without sounding scripted?",
              },
            },
            {
              techniqueName: "Quick Wrap-Up Ready",
              objective: {
                es: "Las 2 preguntas de entrevista están listas: finaliza para ver el feedback detallado.",
                en: "Both interview questions are complete: end the session for detailed coaching.",
              },
              guidingQuestion: {
                es: "Pulsa Finalizar y evaluar para ver tu diagnóstico, CV y respuesta calibrada.",
                en: "Click End & evaluate to inspect your full diagnosis, CV alignment, and sample reply.",
              },
            },
          ],
          keywords: [
            "outbound",
            "b2b",
            "metrics",
            "follow-up",
            "discovery",
            "value",
            "conversational",
            "pipeline",
          ],
          actionKeywords: [
            "book",
            "discovery",
            "follow up",
            "next step",
            "calendar",
            "test",
            "research",
          ],
          empathyKeywords: ["fair", "makes sense", "totally", "understand", "respect"],
          sampleStrongReplyEn:
            "My BPO background gave me strong call stamina and objection composure—now I pair that with quick pain discovery and a clear 15-minute next step tailored to the buyer's workflow.",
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
          turnHints: [
            {
              techniqueName: "Disarm & Permission-Based Hook",
              objective: {
                es: "Bajar la guardia sin ponerte a la defensiva y pedir unos segundos con contexto B2B.",
                en: "Lower defensiveness immediately and ask for brief permission with B2B context.",
              },
              guidingQuestion: {
                es: "¿Cómo validas su franqueza y pides permiso corto sin sonar a call center tradicional?",
                en: "How do you acknowledge their candor and earn brief permission without sounding scripted?",
              },
            },
            {
              techniqueName: "Contrast & Hypothesis Question",
              objective: {
                es: "Retar con respeto el 'estamos bien así' planteando una hipótesis de mejora.",
                en: "Gently challenge 'status quo' with a hypothesis around operational friction.",
              },
              guidingQuestion: {
                es: "¿Qué fricción oculta suele aparecer en equipos que creen tenerlo resuelto?",
                en: "What hidden friction often shows up for teams that feel set with their current setup?",
              },
            },
            {
              techniqueName: "Low-Friction Micro-Commitment",
              objective: {
                es: "Concretar un espacio breve y claro sin presionar de más.",
                en: "Lock in a low-friction, time-bound next step.",
              },
              guidingQuestion: {
                es: "¿Cómo defines la duración, el propósito y el cierre de esa reunión breve?",
                en: "How do you frame the time, agenda, and next step cleanly?",
              },
            },
          ],
          keywords: ["b2b", "team", "time", "workflow", "15-minute", "calendar", "value", "relevant"],
          actionKeywords: [
            "15-minute",
            "calendar",
            "thursday",
            "book",
            "intro",
            "schedule",
            "send invite",
          ],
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
            es: "Preguntas rotativas de nivel BDR: 2 respuestas + cierre rápido y coaching detallado.",
            en: "Rotating role-specific BDR interview questions: 2 answers + quick wrap-up and detailed coaching.",
          },
          counterpartRole: "VP of Sales · US Tech Company",
          openingLineEn:
            "Walk me through how you structure a cold outreach sequence and handle an immediate brush-off from a busy decision-maker.",
          openingPoolEn: [
            "Walk me through how you structure a cold outreach sequence and handle an immediate brush-off from a busy decision-maker.",
            "Looking at your past outreach or sales numbers, what broke down most often in your funnel and how did you diagnose and fix it?",
            "How do you tailor your messaging when reaching out to a decision-maker versus a day-to-day operator on the same team?",
            "When a prospect tells you 'Send me an email' on a cold call, how do you respond to keep real momentum?",
          ],
          followUpsEn: [
            "If they reply 'We already have a vendor or process for this,' how do you pivot into a sharp contrast question?",
            "How do you prioritize accounts and channels when your pipeline feels slow mid-month?",
          ],
          followUpPoolEn: [
            "If they reply 'We already have a vendor or process for this,' how do you pivot into a sharp contrast question?",
            "How do you prioritize accounts and channels when your pipeline feels slow mid-month?",
            "What makes a BDR discovery call actually earn a next step with leadership instead of getting stalled?",
            "How do you research an account in under three minutes before dialing or sending a note?",
          ],
          interviewWrapUpEn:
            "Quick wrap-up: solid signal on your outbound execution and handling of buyer friction. Click End & evaluate whenever you're ready for the full breakdown.",
          turnHints: [
            {
              techniqueName: "Sequence + Contrast Pivot",
              objective: {
                es: "Mostrar criterio en multicanal y respuesta serena ante el rechazo o proveedor actual.",
                en: "Show multi-touch discipline and calm contrast when facing brush-offs or incumbents.",
              },
              guidingQuestion: {
                es: "¿Qué pregunta abre curiosidad sin chocar de frente con su estado actual?",
                en: "What question sparks curiosity without clashing head-on with their current setup?",
              },
            },
            {
              techniqueName: "Funnel Diagnosis & Conversion",
              objective: {
                es: "Hablar con precisión de embudo, hábitos de ejecución y cierre de reunión.",
                en: "Speak clearly about funnel bottlenecks, execution habits, and meeting conversion.",
              },
              guidingQuestion: {
                es: "¿Qué ajustas primero cuando cae la tasa de respuesta o de reuniones agendadas?",
                en: "What do you adjust first when reply rates or booked meetings dip?",
              },
            },
            {
              techniqueName: "Quick Wrap-Up Ready",
              objective: {
                es: "Entrevista lista para cierre y evaluación detallada.",
                en: "Interview ready for wrap-up and detailed evaluation.",
              },
              guidingQuestion: {
                es: "Finaliza para revisar tu análisis completo.",
                en: "End session to review your full coaching breakdown.",
              },
            },
          ],
          keywords: [
            "sequence",
            "quota",
            "pain",
            "discovery",
            "vendor",
            "pipeline",
            "conversion",
            "outreach",
          ],
          actionKeywords: [
            "book",
            "calendar",
            "discovery",
            "next step",
            "follow up",
            "pilot",
            "intro",
          ],
          empathyKeywords: ["fair", "makes sense", "totally", "understand", "respect"],
          sampleStrongReplyEn:
            "I pair short multi-touch sequences with a calm contrast question around workflow friction, then push for a focused 15-minute discovery call to confirm real urgency.",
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
          turnHints: [
            {
              techniqueName: "20-Second Value Hook",
              objective: {
                es: "Respetar su agenda y entregar relevancia de negocio en segundos.",
                en: "Respect their calendar and deliver relevant business context fast.",
              },
              guidingQuestion: {
                es: "¿Cómo dices quién eres, por qué llamas y qué problema operativo atacas en 2 frases?",
                en: "How do you state who you are, why you called, and the operational pain in two sentences?",
              },
            },
            {
              techniqueName: "Pain Probe Over Feature Dump",
              objective: {
                es: "Indagar impacto antes de enumerar funcionalidades del producto.",
                en: "Probe operational impact before listing product features.",
              },
              guidingQuestion: {
                es: "¿Qué pregunta corta te ayuda a confirmar si el problema duele de verdad?",
                en: "What sharp question confirms whether the bottleneck truly costs them time or money?",
              },
            },
            {
              techniqueName: "Clear Calendar Close",
              objective: {
                es: "Confirmar día, hora corta y objetivo concreto de la llamada siguiente.",
                en: "Confirm a short slot, clear agenda, and concrete next step.",
              },
              guidingQuestion: {
                es: "¿Cómo cierras para que la invitación de calendario tenga propósito claro?",
                en: "How do you lock the meeting so both sides know the exact goal?",
              },
            },
          ],
          keywords: [
            "seconds",
            "bottlenecks",
            "workflow",
            "team",
            "calendar",
            "tuesday",
            "15-minute",
            "value",
          ],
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
            es: "2 preguntas clave para pasar de soporte/retención en BPO a gestión proactiva de cuentas B2B y cierre rápido.",
            en: "2 focused questions shifting from BPO support/retention into proactive B2B account growth, followed by a quick wrap-up.",
          },
          counterpartRole: "Director of Customer Success · US B2B",
          openingLineEn:
            "Coming from BPO, you're used to solving issues fast. How do you shift from reactive ticket or call resolution to proactive B2B account growth and retention?",
          followUpsEn: [
            "In B2B, a happy user doesn't always equal a renewed contract if the economic buyer doesn't see ROI. How do you engage leadership early?",
            "How do you handle a client who treats Customer Success like free tech support instead of a strategic partner?",
          ],
          interviewWrapUpEn:
            "Quick wrap-up: good focus on pairing speed with proactive outcomes and stakeholder alignment. End the interview whenever you're ready for your feedback.",
          turnHints: [
            {
              techniqueName: "Reactive-to-Proactive Shift",
              objective: {
                es: "Valorar tu agilidad resolutiva y sumarle anticipación, adopción y ROI.",
                en: "Pair fast issue resolution with proactive adoption and ROI tracking.",
              },
              guidingQuestion: {
                es: "¿Cómo pasas de apagar incendios a prevenir problemas antes de que ocurran?",
                en: "How do you move from fixing tickets to spotting risk and driving value early?",
              },
            },
            {
              techniqueName: "Multi-Threading & Value Alignment",
              objective: {
                es: "Conectar el uso diario del equipo con los indicadores que importan al liderazgo.",
                en: "Connect day-to-day usage to metrics leadership cares about.",
              },
              guidingQuestion: {
                es: "¿Qué información o reunión preparas para que el sponsor vea retorno real?",
                en: "How do you align daily team wins with executive ROI?",
              },
            },
            {
              techniqueName: "Quick Wrap-Up Ready",
              objective: {
                es: "Cierre de entrevista completado: pasa a evaluar tu rendimiento.",
                en: "Interview questions wrapped: end the session to review your coaching feedback.",
              },
              guidingQuestion: {
                es: "Finaliza la entrevista para ver tu diagnóstico y respuesta calibrada.",
                en: "End the interview to inspect your diagnosis and calibrated reply.",
              },
            },
          ],
          keywords: [
            "proactive",
            "roi",
            "adoption",
            "stakeholder",
            "renewal",
            "value",
            "onboarding",
            "churn",
          ],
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
          turnHints: [
            {
              techniqueName: "Validate Without Defensiveness",
              objective: {
                es: "Aceptar su percepción sin justificarte a la defensiva y abrir espacio a metas de negocio.",
                en: "Validate their perspective calmly and pivot toward business outcomes.",
              },
              guidingQuestion: {
                es: "¿Cómo reconoces su percepción y preguntas qué resultado esperan este trimestre?",
                en: "How do you validate their view and ask what outcomes matter most this quarter?",
              },
            },
            {
              techniqueName: "Outcome-to-Workflow Mapping",
              objective: {
                es: "Conectar el uso del producto con una meta trimestral concreta del cliente.",
                en: "Tie product workflows directly to a concrete quarterly target.",
              },
              guidingQuestion: {
                es: "¿Qué flujo concreto activarías primero para que vean un resultado rápido?",
                en: "Which workflow would you prioritize first to show fast, tangible value?",
              },
            },
            {
              techniqueName: "Mutual Action & Check-In",
              objective: {
                es: "Dejar acordado el plan, el resumen escrito y la próxima revisión.",
                en: "Confirm the action items, written recap, and follow-up check-in.",
              },
              guidingQuestion: {
                es: "¿Qué acordaste enviar y cuándo revisan el avance juntos?",
                en: "What recap do you commit to sending, and when do you review progress?",
              },
            },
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
            es: "2 preguntas sobre recuperación de adopción, expansión y renovación con sponsors, más cierre rápido.",
            en: "2 focused questions on adoption recovery, expansion, and sponsor alignment, plus a quick wrap-up.",
          },
          counterpartRole: "Head of Customer Success · US SaaS",
          openingLineEn:
            "Tell me about a time an enterprise client threatened to churn due to low adoption. How did you turn that account around?",
          followUpsEn: [
            "Once you stabilized their usage, how did you introduce an expansion conversation without breaking trust?",
            "And if the executive sponsor goes dark 60 days before renewal, what is your escalation playbook?",
          ],
          interviewWrapUpEn:
            "Quick wrap-up: clear structure around risk recovery and protecting renewal momentum. End the interview whenever you're ready for your coaching report.",
          turnHints: [
            {
              techniqueName: "Risk Diagnosis -> Success Plan -> ROI",
              objective: {
                es: "Mostrar diagnóstico de raíz, plan de adopción y cierre con impacto en retención.",
                en: "Show root-cause diagnosis, adoption plan, and retention impact.",
              },
              guidingQuestion: {
                es: "¿Cómo identificas dónde se frenó la adopción y qué plan ejecutas con el equipo?",
                en: "How do you pinpoint adoption friction and align a recovery plan?",
              },
            },
            {
              techniqueName: "Earned Expansion Timing",
              objective: {
                es: "Proponer expansión solo cuando hay valor comprobado y necesidad real del cliente.",
                en: "Frame expansion around proven value and organic client demand.",
              },
              guidingQuestion: {
                es: "¿Qué señal de éxito previo valida abrir una conversación de expansión?",
                en: "What usage or value milestone makes an expansion conversation natural?",
              },
            },
            {
              techniqueName: "Quick Wrap-Up Ready",
              objective: {
                es: "Cierre de entrevista completado: pasa a evaluar tu rendimiento.",
                en: "Interview questions wrapped: end the session to review your coaching feedback.",
              },
              guidingQuestion: {
                es: "Finaliza la entrevista para ver tu diagnóstico y respuesta calibrada.",
                en: "End the interview to inspect your diagnosis and calibrated reply.",
              },
            },
          ],
          keywords: [
            "adoption",
            "stakeholder",
            "roi",
            "churn",
            "renewal",
            "expansion",
            "playbook",
            "usage",
          ],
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
          turnHints: [
            {
              techniqueName: "Empathy + Discovery of ROI Gap",
              objective: {
                es: "Agradecer la transparencia y preguntar qué evidencia necesita su dirección para renovar.",
                en: "Thank their candor and uncover what proof leadership needs for renewal.",
              },
              guidingQuestion: {
                es: "¿Cómo validas su franqueza y preguntas qué métrica o resultado falta demostrar?",
                en: "How do you validate their honesty and ask what proof leadership needs?",
              },
            },
            {
              techniqueName: "Fast Enablement Plan",
              objective: {
                es: "Proponer una acción corta y práctica para destrabar el módulo clave.",
                en: "Propose a focused, fast enablement step for the underused module.",
              },
              guidingQuestion: {
                es: "¿Qué dinámica corta propones para activar a los managers sin quitarles horas?",
                en: "What brief enablement step helps managers adopt the module quickly?",
              },
            },
            {
              techniqueName: "ROI Summary & Calendar Lock",
              objective: {
                es: "Confirmar entregable para el VP, fechas en agenda y revisión de métricas.",
                en: "Confirm the VP summary, calendar holds, and metric review.",
              },
              guidingQuestion: {
                es: "¿Cómo cierras el compromiso de fechas y revisión de resultados?",
                en: "How do you lock the calendar dates and ROI review clearly?",
              },
            },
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
    brand: "STUDIO DE VOZ B2B",
    title: "Entrenador de Conversación",
    subtitle:
      "Menús desplegables, nichos BDR y CV opcional antes de entrar a la cabina enfocada.",
    roleSelectLabel: "Rol",
    levelSelectLabel: "Nivel",
    modeSelectLabel: "Formato",
    nicheSelectLabel: "Nicho BDR",
    csmNicheSoonLabel: "Nichos CSM · Coming Soon",
    csmNicheSoonDesc:
      "Los nichos específicos para Customer Success están en camino (Coming Soon). Por ahora puedes entrenar CSM en base B2B general o subir tu CV.",
    comingSoonOption: "Más roles B2B (Coming Soon)",
    levelBpoToB2b: "BPO -> B2B",
    levelRoleSpecific: "Role-Specific",
    modeInterview: "Interview (2 preguntas + cierre)",
    modeMockCall: "Mock Call",
    recommendedPrefix: "Sugerido por tu perfil:",
    useRecommendedBtn: "Aplicar sugerido",
    cvSectionTitle: "CV o trayectoria (opcional para feedback)",
    cvPlaceholder:
      "Pega aquí un resumen de tu CV, logros o experiencia (ej. ventas, retención, logística, métricas)...",
    cvUploadBtn: "Subir .txt / .md",
    cvLoadedLabel: "CV cargado",
    cvClearBtn: "Limpiar CV",
    inCall: "En vivo",
    listeningSignal: "Escuchando",
    aiSpeakingSignal: "Respondiendo",
    ready: "Listo",
    interviewWrappedBadge: "Entrevista cerrada · Lista para evaluar",
    startSession: "Iniciar",
    endSession: "Finalizar y evaluar",
    resetSession: "Nueva sesión",
    transcriptTitle: "Transcripción · US English",
    inputPlaceholder: "Usa el micrófono o escribe tu respuesta en inglés...",
    micAriaStart: "Activar micrófono (EN)",
    micAriaStop: "Detener micrófono",
    micListeningHint: "Escuchando en inglés US... habla y luego envía.",
    micErrorHint: "No se pudo capturar audio. Revisa el permiso del micrófono.",
    sendBtn: "Enviar",
    youLabel: "Tú",
    aiTyping: "Contraparte US respondiendo...",
    hintToggle: "Pista",
    hintHide: "Ocultar pista",
    hintTechniqueLabel: "Marco",
    hintObjectiveLabel: "Objetivo",
    hintQuestionLabel: "Pregunta guía",
    feedbackTitle: "Coaching Ejecutivo · Detalle Final",
    evaluatingLabel: "Contrastando tu CV y tus respuestas como entrevistador US B2B...",
    scoreLabel: "Puntaje",
    turnsLabel: "Turnos",
    durationLabel: "Tiempo",
    clarityLabel: "Vocabulario",
    overallDiagnosisTitle: "Diagnóstico general",
    strengthsTitle: "Puntos fuertes",
    weaknessesTitle: "Puntos débiles y brechas",
    recommendationsTitle: "Recomendaciones extra",
    modelReplyTitle: "Respuesta calibrada High-Ticket (US English)",
    noTurnsWarning: "Envía al menos 1 respuesta para generar el análisis de coaching.",
    historyTitle: "Historial reciente",
    historyEmpty: "Sin sesiones guardadas todavía.",
    clearHistory: "Borrar",
  },
  en: {
    brand: "B2B VOICE STUDIO",
    title: "Conversation Trainer",
    subtitle:
      "Dropdown selectors, BDR niches, and optional CV context before entering the focused booth.",
    roleSelectLabel: "Role",
    levelSelectLabel: "Level",
    modeSelectLabel: "Format",
    nicheSelectLabel: "BDR Niche",
    csmNicheSoonLabel: "CSM Niches · Coming Soon",
    csmNicheSoonDesc:
      "Dedicated CSM niches are coming soon. For now you can practice CSM with general B2B context and add your CV.",
    comingSoonOption: "More B2B roles (Coming Soon)",
    levelBpoToB2b: "BPO -> B2B",
    levelRoleSpecific: "Role-Specific",
    modeInterview: "Interview (2 questions + wrap-up)",
    modeMockCall: "Mock Call",
    recommendedPrefix: "Suggested for your profile:",
    useRecommendedBtn: "Apply suggestion",
    cvSectionTitle: "CV or background (optional for coaching)",
    cvPlaceholder:
      "Paste a CV summary, key metrics, or work history (e.g., sales, retention, logistics, outbound)...",
    cvUploadBtn: "Upload .txt / .md",
    cvLoadedLabel: "CV loaded",
    cvClearBtn: "Clear CV",
    inCall: "Live",
    listeningSignal: "Listening",
    aiSpeakingSignal: "Responding",
    ready: "Ready",
    interviewWrappedBadge: "Interview wrapped · Ready to evaluate",
    startSession: "Start",
    endSession: "End & evaluate",
    resetSession: "New session",
    transcriptTitle: "Transcript · US English",
    inputPlaceholder: "Use the mic or type your reply in English...",
    micAriaStart: "Start microphone (EN)",
    micAriaStop: "Stop microphone",
    micListeningHint: "Listening in US English... speak clearly, then send.",
    micErrorHint: "Could not capture audio. Check microphone permissions.",
    sendBtn: "Send",
    youLabel: "You",
    aiTyping: "US counterpart responding...",
    hintToggle: "Hint",
    hintHide: "Hide hint",
    hintTechniqueLabel: "Framework",
    hintObjectiveLabel: "Objective",
    hintQuestionLabel: "Guiding question",
    feedbackTitle: "Executive Coaching · Detailed Debrief",
    evaluatingLabel: "Cross-checking your CV and replies as a US B2B hiring leader...",
    scoreLabel: "Score",
    turnsLabel: "Turns",
    durationLabel: "Time",
    clarityLabel: "Vocabulary",
    overallDiagnosisTitle: "Overall diagnosis",
    strengthsTitle: "Strengths",
    weaknessesTitle: "Weaknesses & blind spots",
    recommendationsTitle: "Extra recommendations",
    modelReplyTitle: "High-ticket calibrated reply (US English)",
    noTurnsWarning: "Send at least 1 reply to generate a coaching breakdown.",
    historyTitle: "Recent history",
    historyEmpty: "No saved sessions yet.",
    clearHistory: "Clear",
  },
} as const;

export default function VoiceTrainerHome() {
  const [uiLang, setUiLang] = useState<UiLang>("es");
  const [selectedRole, setSelectedRole] = useState<RoleId>("bdr");
  const [selectedLevel, setSelectedLevel] = useState<LevelId>("bpo_to_b2b");
  const [selectedMode, setSelectedMode] = useState<ModeId>("interview");
  const [selectedNiche, setSelectedNiche] = useState<NicheId>("general");
  const [cvText, setCvText] = useState<string>("");
  const [cvFileName, setCvFileName] = useState<string>("");

  const [activeOpeningEn, setActiveOpeningEn] = useState<string>(
    ROLE_TRACKS[0].levels.bpo_to_b2b.interview.openingLineEn
  );
  const [activeFollowUpsEn, setActiveFollowUpsEn] = useState<string[]>(
    ROLE_TRACKS[0].levels.bpo_to_b2b.interview.followUpsEn
  );

  const [isCallActive, setIsCallActive] = useState<boolean>(false);
  const [interviewWrapped, setInterviewWrapped] = useState<boolean>(false);
  const [seconds, setSeconds] = useState<number>(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState<string>("");
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [showSummary, setShowSummary] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [history, setHistory] = useState<SessionRecord[]>([]);

  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [coachingReport, setCoachingReport] =
    useState<TailoredCoachingReport | null>(null);

  const [speechSupported, setSpeechSupported] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [micError, setMicError] = useState<boolean>(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextBeforeSpeechRef = useRef<string>("");

  const t = UI_TEXT[uiLang];
  const isBdrRole = selectedRole === "bdr";
  const effectiveNiche: NicheId = isBdrRole ? selectedNiche : "general";
  const currentRole =
    ROLE_TRACKS.find((role) => role.id === selectedRole) ?? ROLE_TRACKS[0];
  const currentSession = currentRole.levels[selectedLevel][selectedMode];
  const currentNicheMeta =
    NICHE_OPTIONS.find((n) => n.id === selectedNiche) ?? NICHE_OPTIONS[0];
  const recommendedNicheId = recommendNicheFromText(cvText);
  const recommendedNicheMeta =
    NICHE_OPTIONS.find((n) => n.id === recommendedNicheId) ?? NICHE_OPTIONS[0];

  const levelBadge =
    selectedLevel === "bpo_to_b2b" ? "BPO -> B2B" : "ROLE-SPECIFIC";

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SessionRecord[];
        if (Array.isArray(parsed)) {
          setHistory(parsed);
        }
      }
    } catch {
      // Ignorar errores de lectura
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechRec) {
      setSpeechSupported(true);
    }
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const stopRecording = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignorar si ya estaba detenido
    }
    setIsRecording(false);
  };

  const toggleRecording = () => {
    if (!speechSupported || !isCallActive || isAiThinking || interviewWrapped) return;

    if (isRecording) {
      stopRecording();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    setMicError(false);
    baseTextBeforeSpeechRef.current = userInput.trim();

    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let spokenChunk = "";
      for (let i = 0; i < event.results.length; i++) {
        spokenChunk += event.results[i][0].transcript;
      }
      const prefix = baseTextBeforeSpeechRef.current;
      const combined = prefix
        ? `${prefix} ${spokenChunk.trim()}`
        : spokenChunk.trim();
      setUserInput(combined);
    };

    recognition.onerror = () => {
      setMicError(true);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsRecording(true);
    } catch {
      setMicError(true);
      setIsRecording(false);
    }
  };

  const resetSessionState = () => {
    stopRecording();
    setInterviewWrapped(false);
    setShowSummary(false);
    setCoachingReport(null);
    setMessages([]);
    setSeconds(0);
    setUserInput("");
    setShowHint(false);
    setMicError(false);
  };

  const handleCvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      setCvText(content.slice(0, 3500));
      setCvFileName(file.name);
    } catch {
      // Ignorar error de lectura de archivo
    }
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

  const userResponses = messages.filter((m) => m.sender === "user");
  const currentTurnIndex = Math.min(
    userResponses.length,
    currentSession.turnHints.length - 1
  );
  const activeHint = currentSession.turnHints[Math.max(0, currentTurnIndex)];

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
    if (avgWords >= 10 && avgWords <= 50) {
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

  const saveSessionToHistory = (
    finalScore: number,
    turnCount: number,
    elapsedSec: number
  ) => {
    if (turnCount === 0) return;
    const newRecord: SessionRecord = {
      id: `${Date.now()}`,
      roleCode: currentRole.code,
      levelLabel: levelBadge,
      niche: effectiveNiche,
      mode: selectedMode,
      score: finalScore,
      turns: turnCount,
      duration: formatTime(elapsedSec),
      createdAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    const updated = [newRecord, ...history].slice(0, 6);
    setHistory(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignorar errores de escritura
    }
  };

  const handleStartSession = () => {
    stopRecording();
    setInterviewWrapped(false);
    setShowSummary(false);
    setCoachingReport(null);
    setShowHint(false);
    setMicError(false);
    setSeconds(0);
    setUserInput("");
    setIsCallActive(true);

    const opening =
      isBdrRole &&
      selectedMode === "interview" &&
      currentSession.openingPoolEn
        ? pickRandomItem(currentSession.openingPoolEn, currentSession.openingLineEn)
        : currentSession.openingLineEn;

    const followUps =
      isBdrRole &&
      selectedMode === "interview" &&
      currentSession.followUpPoolEn
        ? pickRandomPair(currentSession.followUpPoolEn, 2)
        : currentSession.followUpsEn;

    setActiveOpeningEn(opening);
    setActiveFollowUpsEn(followUps);

    setMessages([
      {
        sender: "ai",
        text: opening,
        timestamp: "00:00",
      },
    ]);
  };

  const handleEndSession = async () => {
    stopRecording();
    setIsCallActive(false);
    setInterviewWrapped(false);
    setIsAiThinking(false);
    setShowSummary(true);
    saveSessionToHistory(score, userResponses.length, seconds);

    if (userResponses.length === 0) return;

    setIsEvaluating(true);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate",
          uiLang,
          role: selectedRole,
          level: selectedLevel,
          mode: selectedMode,
          niche: effectiveNiche,
          cvContext: cvText,
          history: messages,
          counterpartRole: currentSession.counterpartRole,
          scenarioTitle: currentSession.title[uiLang],
        }),
      });
      const report = (await res.json()) as TailoredCoachingReport;
      if (report && report.overallDiagnosis) {
        setCoachingReport(report);
      }
    } catch {
      // Fallback silencioso
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRecording) {
      stopRecording();
    }
    const trimmed = userInput.trim();
    if (!trimmed || !isCallActive || isAiThinking || interviewWrapped) return;

    const currentStamp = formatTime(seconds);
    const updatedMessages: Message[] = [
      ...messages,
      { sender: "user", text: trimmed, timestamp: currentStamp },
    ];

    setMessages(updatedMessages);
    setUserInput("");
    setIsAiThinking(true);

    const userTurnCount = updatedMessages.filter((m) => m.sender === "user").length;
    const isInterviewWrapUp =
      selectedMode === "interview" && userTurnCount >= INTERVIEW_MAX_USER_QUESTIONS;

    const baseLineEn = isInterviewWrapUp
      ? currentSession.interviewWrapUpEn ||
        "Quick wrap-up: that gives me enough signal to evaluate your interview. Click End & evaluate when ready."
      : activeFollowUpsEn[
          Math.min(userTurnCount - 1, Math.max(0, activeFollowUpsEn.length - 1))
        ] || currentSession.followUpsEn[0];

    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "chat",
          role: selectedRole,
          level: selectedLevel,
          mode: selectedMode,
          niche: effectiveNiche,
          cvContext: cvText,
          turnIndex: userTurnCount,
          userReply: trimmed,
          history: updatedMessages,
          defaultFollowUpEn: baseLineEn,
          isWrapUpTurn: isInterviewWrapUp,
          counterpartRole: currentSession.counterpartRole,
        }),
      });
      const data = (await res.json()) as { replyEn?: string };
      const nextAiLine = data.replyEn?.trim() || baseLineEn;

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: nextAiLine,
          timestamp: formatTime(seconds + 1),
        },
      ]);

      if (isInterviewWrapUp) {
        setInterviewWrapped(true);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: baseLineEn,
          timestamp: formatTime(seconds + 1),
        },
      ]);
      if (isInterviewWrapUp) {
        setInterviewWrapped(true);
      }
    } finally {
      setIsAiThinking(false);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignorar errores
    }
  };

  const previewOpening =
    isBdrRole && selectedMode === "interview"
      ? activeOpeningEn
      : currentSession.openingLineEn;

  return (
    <main className="relative min-h-screen bg-[#070709] text-zinc-100 px-6 py-10 md:px-12 md:py-14 selection:bg-[#EAE3D2] selection:text-[#070709] overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,rgba(234,227,210,0.065),transparent_70%)]"
      />

      <div className="relative max-w-2xl mx-auto space-y-7">
        <header className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#EAE3D2]" />
              <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-[#D8CBB2]/80">
                {t.brand}
              </p>
            </div>
            <h1 className="text-xl md:text-2xl font-light tracking-[-0.025em] text-white">
              {t.title}
            </h1>
            {!isCallActive && (
              <p className="text-xs md:text-sm text-zinc-400 font-light leading-relaxed pt-0.5">
                {t.subtitle}
              </p>
            )}
          </div>

          <div className="inline-flex items-center rounded-full border border-white/[0.09] bg-white/[0.025] p-1 backdrop-blur-md shrink-0">
            <button
              type="button"
              onClick={() => setUiLang("es")}
              className={`px-3 py-1 rounded-full text-xs font-mono transition-all duration-300 cursor-pointer ${
                uiLang === "es"
                  ? "bg-[#EAE3D2] text-[#070709] font-medium"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setUiLang("en")}
              className={`px-3 py-1 rounded-full text-xs font-mono transition-all duration-300 cursor-pointer ${
                uiLang === "en"
                  ? "bg-[#EAE3D2] text-[#070709] font-medium"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              EN
            </button>
          </div>
        </header>

        {!isCallActive && (
          <>
            <section
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                isBdrRole ? "md:grid-cols-4" : "md:grid-cols-3"
              } gap-3`}
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="role-select"
                  className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500 block"
                >
                  {t.roleSelectLabel}
                </label>
                <select
                  id="role-select"
                  value={selectedRole}
                  onChange={(e) => {
                    setSelectedRole(e.target.value as RoleId);
                    resetSessionState();
                  }}
                  className="w-full h-11 rounded-2xl border border-white/[0.09] bg-[#0D0E12] px-3 text-xs text-white outline-none focus:border-[#EAE3D2]/50 transition cursor-pointer"
                >
                  {ROLE_TRACKS.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.code} — {role.name[uiLang]}
                    </option>
                  ))}
                  <option value="" disabled>
                    {t.comingSoonOption}
                  </option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="level-select"
                  className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500 block"
                >
                  {t.levelSelectLabel}
                </label>
                <select
                  id="level-select"
                  value={selectedLevel}
                  onChange={(e) => {
                    setSelectedLevel(e.target.value as LevelId);
                    resetSessionState();
                  }}
                  className="w-full h-11 rounded-2xl border border-white/[0.09] bg-[#0D0E12] px-3 text-xs text-white outline-none focus:border-[#EAE3D2]/50 transition cursor-pointer"
                >
                  <option value="bpo_to_b2b">{t.levelBpoToB2b}</option>
                  <option value="role_specific">{t.levelRoleSpecific}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="mode-select"
                  className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500 block"
                >
                  {t.modeSelectLabel}
                </label>
                <select
                  id="mode-select"
                  value={selectedMode}
                  onChange={(e) => {
                    setSelectedMode(e.target.value as ModeId);
                    resetSessionState();
                  }}
                  className="w-full h-11 rounded-2xl border border-white/[0.09] bg-[#0D0E12] px-3 text-xs text-white outline-none focus:border-[#EAE3D2]/50 transition cursor-pointer"
                >
                  <option value="interview">{t.modeInterview}</option>
                  <option value="mock_call">{t.modeMockCall}</option>
                </select>
              </div>

              {isBdrRole && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="niche-select"
                    className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500 block"
                  >
                    {t.nicheSelectLabel}
                  </label>
                  <select
                    id="niche-select"
                    value={selectedNiche}
                    onChange={(e) => setSelectedNiche(e.target.value as NicheId)}
                    className="w-full h-11 rounded-2xl border border-white/[0.09] bg-[#0D0E12] px-3 text-xs text-white outline-none focus:border-[#EAE3D2]/50 transition cursor-pointer"
                  >
                    {NICHE_OPTIONS.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label[uiLang]}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-4 md:p-5 space-y-4">
              {isBdrRole ? (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 max-w-lg">
                    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#D8CBB2]/80">
                      {currentNicheMeta.label[uiLang]}
                    </p>
                    <p className="text-xs text-zinc-300 font-light leading-relaxed">
                      {currentNicheMeta.reason[uiLang]}
                    </p>
                    <p className="text-[11px] text-zinc-500 font-light leading-relaxed">
                      {currentNicheMeta.tip[uiLang]}
                    </p>
                  </div>

                  {cvText.trim().length > 0 && recommendedNicheId !== selectedNiche && (
                    <div className="rounded-xl border border-[#EAE3D2]/25 bg-[#EAE3D2]/[0.04] px-3 py-2 text-right space-y-1">
                      <span className="text-[10px] font-mono text-[#D8CBB2] block">
                        {t.recommendedPrefix} {recommendedNicheMeta.label[uiLang]}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedNiche(recommendedNicheId)}
                        className="text-[11px] font-mono underline text-white hover:text-[#EAE3D2] cursor-pointer"
                      >
                        {t.useRecommendedBtn}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/35 px-3.5 py-2.5">
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#D8CBB2]/80">
                      {t.csmNicheSoonLabel}
                    </p>
                    <p className="text-xs text-zinc-400 font-light leading-relaxed">
                      {t.csmNicheSoonDesc}
                    </p>
                  </div>
                  <span className="rounded-full border border-[#EAE3D2]/25 bg-[#EAE3D2]/[0.05] px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#EAE3D2] shrink-0">
                    Coming Soon
                  </span>
                </div>
              )}

              <div className="border-t border-white/[0.06] pt-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="cv-textarea"
                    className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500"
                  >
                    {t.cvSectionTitle}
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="text-[11px] font-mono text-[#D8CBB2]/85 hover:text-[#EAE3D2] cursor-pointer">
                      {t.cvUploadBtn}
                      <input
                        type="file"
                        accept=".txt,.md,.csv"
                        onChange={handleCvFileChange}
                        className="hidden"
                      />
                    </label>
                    {cvText.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCvText("");
                          setCvFileName("");
                        }}
                        className="text-[11px] font-mono text-zinc-500 hover:text-white cursor-pointer"
                      >
                        {t.cvClearBtn}
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  id="cv-textarea"
                  rows={2}
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  placeholder={t.cvPlaceholder}
                  className="w-full rounded-xl border border-white/[0.08] bg-black/55 p-3 text-xs text-zinc-200 placeholder-zinc-600 outline-none focus:border-[#EAE3D2]/45 transition resize-none leading-relaxed"
                />

                {cvFileName && (
                  <p className="text-[10px] font-mono text-[#D8CBB2]/75">
                    {t.cvLoadedLabel}: {cvFileName}
                  </p>
                )}
              </div>
            </section>
          </>
        )}

        <section className="rounded-3xl border border-white/[0.08] bg-white/[0.02] backdrop-blur-xl p-6 md:p-7 space-y-5 shadow-[0_28px_80px_-34px_rgba(0,0,0,0.9)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
            <div className="space-y-1">
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#D8CBB2]/75">
                {currentRole.code} · {levelBadge} · {currentSession.counterpartRole}
              </p>
              <h2 className="text-base md:text-lg font-normal text-white">
                {currentSession.title[uiLang]}
              </h2>
              {!isCallActive && (
                <p className="text-xs text-zinc-400 font-light leading-relaxed">
                  {currentSession.description[uiLang]}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums rounded-full border border-white/[0.08] bg-black/45 px-3.5 py-1.5">
              <span
                className={`h-2 w-2 rounded-full transition-all duration-300 ${
                  isRecording
                    ? "bg-[#EAE3D2] animate-ping"
                    : isCallActive
                    ? "bg-[#EAE3D2] animate-pulse"
                    : "bg-zinc-600"
                }`}
              />
              <span className="text-zinc-200">
                {isCallActive
                  ? isRecording
                    ? `${t.listeningSignal} · ${formatTime(seconds)}`
                    : isAiThinking
                    ? `${t.aiSpeakingSignal} · ${formatTime(seconds)}`
                    : `${t.inCall} · ${formatTime(seconds)}`
                  : t.ready}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-black/50 px-4 py-2.5 flex items-center justify-between gap-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-zinc-500 shrink-0">
              US · EN
            </span>

            <div
              aria-hidden="true"
              className="flex items-center justify-center gap-[3px] h-6 flex-1 max-w-md"
            >
              {WAVE_BAR_HEIGHTS.map((baseHeight, index) => {
                const activeScale =
                  isRecording || isAiThinking ? 1 : isCallActive ? 0.62 : 0.22;
                const heightPx = Math.max(
                  3,
                  Math.round(baseHeight * 0.22 * activeScale)
                );
                return (
                  <span
                    key={index}
                    style={{
                      height: `${heightPx}px`,
                      animationDelay: `${(index % 6) * 110}ms`,
                    }}
                    className={`w-[2px] rounded-full transition-all duration-300 ${
                      isRecording
                        ? "bg-[#EAE3D2] animate-pulse"
                        : isAiThinking
                        ? "bg-white animate-pulse"
                        : isCallActive
                        ? "bg-zinc-300/80 animate-pulse"
                        : "bg-zinc-700/70"
                    }`}
                  />
                );
              })}
            </div>

            <span className="text-[11px] font-mono tabular-nums text-zinc-500 shrink-0">
              {formatTime(seconds)}
            </span>
          </div>

          {!isCallActive && messages.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.06] bg-black/45 p-5 space-y-1.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500">
                {currentSession.counterpartRole}
              </p>
              <p className="text-sm md:text-base text-zinc-100 font-light leading-relaxed">
                &ldquo;{previewOpening}&rdquo;
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-500">
                  {t.transcriptTitle}
                </span>
                {isCallActive && activeHint && !interviewWrapped && (
                  <button
                    type="button"
                    onClick={() => setShowHint((prev) => !prev)}
                    className="text-xs font-mono text-[#D8CBB2]/85 hover:text-[#EAE3D2] transition cursor-pointer"
                  >
                    {showHint ? t.hintHide : t.hintToggle}
                  </button>
                )}
              </div>

              {isCallActive && showHint && activeHint && !interviewWrapped && (
                <div className="rounded-2xl border border-[#EAE3D2]/20 bg-[#EAE3D2]/[0.03] p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-zinc-500">
                      {t.hintTechniqueLabel}
                    </span>
                    <span className="font-mono text-[#EAE3D2]">
                      {activeHint.techniqueName}
                    </span>
                  </div>
                  <p className="text-zinc-200 font-light leading-relaxed">
                    <span className="text-zinc-500">{t.hintObjectiveLabel}: </span>
                    {activeHint.objective[uiLang]}
                  </p>
                  <p className="text-zinc-400 font-light leading-relaxed">
                    <span className="text-zinc-500">{t.hintQuestionLabel}: </span>
                    {activeHint.guidingQuestion[uiLang]}
                  </p>
                </div>
              )}

              <div className="rounded-2xl border border-white/[0.06] bg-black/50 p-4 md:p-5 max-h-80 overflow-y-auto space-y-4">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${
                      msg.sender === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-mono text-zinc-500">
                        {msg.sender === "user"
                          ? t.youLabel
                          : currentSession.counterpartRole.split("·")[0].trim()}
                      </span>
                      <span className="text-[10px] font-mono tabular-nums text-zinc-600">
                        {msg.timestamp}
                      </span>
                    </div>
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        msg.sender === "user"
                          ? "bg-[#EAE3D2] text-[#070709] font-normal"
                          : "bg-white/[0.04] text-zinc-200 border border-white/[0.07] font-light"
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
                <div className="space-y-2 pt-1">
                  {interviewWrapped ? (
                    <div className="rounded-2xl border border-[#EAE3D2]/25 bg-[#EAE3D2]/[0.04] px-4 py-3 text-xs font-mono text-[#EAE3D2]">
                      {t.interviewWrappedBadge}
                    </div>
                  ) : (
                    <form onSubmit={handleSendMessage} className="flex items-center gap-2.5">
                      {speechSupported && (
                        <button
                          type="button"
                          onClick={toggleRecording}
                          disabled={isAiThinking}
                          aria-label={isRecording ? t.micAriaStop : t.micAriaStart}
                          title={isRecording ? t.micAriaStop : t.micAriaStart}
                          className={`h-11 w-11 rounded-2xl border transition-all duration-300 flex items-center justify-center shrink-0 cursor-pointer ${
                            isRecording
                              ? "border-[#EAE3D2] bg-[#EAE3D2] text-[#070709] shadow-[0_0_24px_rgba(234,227,210,0.34)]"
                              : "border-white/[0.09] bg-white/[0.03] text-zinc-300 hover:border-[#EAE3D2]/45 hover:text-white"
                          } disabled:opacity-35`}
                        >
                          {isRecording ? (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              className="w-4 h-4"
                            >
                              <rect x="6" y="6" width="12" height="12" rx="2" />
                            </svg>
                          ) : (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="w-4 h-4"
                            >
                              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                              <line x1="12" y1="19" x2="12" y2="22" />
                            </svg>
                          )}
                        </button>
                      )}

                      <input
                        type="text"
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        placeholder={t.inputPlaceholder}
                        className="flex-1 h-11 rounded-2xl border border-white/[0.09] bg-black/60 px-4 text-sm text-white placeholder-zinc-600 outline-none focus:border-[#EAE3D2]/45 transition-all duration-300"
                      />

                      <button
                        type="submit"
                        disabled={!userInput.trim() || isAiThinking}
                        className="h-11 px-5 rounded-2xl bg-[#EAE3D2] text-[#070709] text-xs font-mono uppercase tracking-wider font-medium hover:bg-white transition-all duration-300 disabled:opacity-30 shrink-0 cursor-pointer"
                      >
                        {t.sendBtn}
                      </button>
                    </form>
                  )}

                  {isRecording && (
                    <p className="text-[11px] font-mono text-[#D8CBB2]/85">
                      {t.micListeningHint}
                    </p>
                  )}

                  {micError && (
                    <p className="text-[11px] font-mono text-zinc-500">
                      {t.micErrorHint}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {showSummary && (
            <div className="rounded-2xl border border-white/[0.08] bg-black/55 p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3.5">
                <h3 className="text-xs font-mono uppercase tracking-[0.22em] text-[#EAE3D2]">
                  {t.feedbackTitle}
                </h3>
                <span className="text-xs font-mono text-zinc-500">
                  {currentRole.code} · {levelBadge} · {selectedMode.toUpperCase()} ·{" "}
                  {effectiveNiche.toUpperCase()}
                </span>
              </div>

              {userResponses.length === 0 ? (
                <p className="text-xs text-zinc-400 font-light">
                  {t.noTurnsWarning}
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center tabular-nums">
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                        {t.scoreLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-1 block">
                        {score}/100
                      </span>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                        {t.turnsLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-1 block">
                        {userResponses.length}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                        {t.durationLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-1 block">
                        {formatTime(seconds)}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                        {t.clarityLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-1 block">
                        {matchedKeywords.length}/{currentSession.keywords.length}
                      </span>
                    </div>
                  </div>

                  {isEvaluating ? (
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 text-xs font-mono text-zinc-400 animate-pulse">
                      {t.evaluatingLabel}
                    </div>
                  ) : coachingReport ? (
                    <div className="space-y-5">
                      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-1.5">
                        <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#D8CBB2]/80">
                          {t.overallDiagnosisTitle}
                        </p>
                        <p className="text-xs md:text-sm text-zinc-200 font-light leading-relaxed">
                          {coachingReport.overallDiagnosis}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-4 space-y-2.5">
                          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-emerald-300/85">
                            {t.strengthsTitle}
                          </p>
                          <ul className="space-y-2 text-xs text-zinc-300 font-light leading-relaxed list-disc list-inside">
                            {coachingReport.strengths.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-4 space-y-2.5">
                          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-200/85">
                            {t.weaknessesTitle}
                          </p>
                          <ul className="space-y-2 text-xs text-zinc-300 font-light leading-relaxed list-disc list-inside">
                            {coachingReport.weaknesses.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {coachingReport.extraRecommendations.length > 0 && (
                        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-4 space-y-2">
                          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-zinc-300">
                            {t.recommendationsTitle}
                          </p>
                          <ul className="space-y-1.5 text-xs text-zinc-400 font-light leading-relaxed list-disc list-inside">
                            {coachingReport.extraRecommendations.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="rounded-2xl border border-[#EAE3D2]/20 bg-[#EAE3D2]/[0.03] p-4 space-y-1.5">
                        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#D8CBB2]/75">
                          {t.modelReplyTitle}
                        </p>
                        <p className="text-xs md:text-sm text-zinc-100 font-light leading-relaxed">
                          &ldquo;{coachingReport.upgradedExampleEn || currentSession.sampleStrongReplyEn}&rdquo;
                        </p>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          )}

          <div className="flex items-center justify-end pt-1">
            {!isCallActive ? (
              <button
                type="button"
                onClick={handleStartSession}
                className="px-7 py-2.5 rounded-full bg-[#EAE3D2] text-[#070709] text-xs font-mono uppercase tracking-[0.18em] font-medium hover:bg-white transition-all duration-300 shadow-[0_8px_24px_-8px_rgba(234,227,210,0.4)] cursor-pointer"
              >
                {showSummary ? t.resetSession : t.startSession}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEndSession}
                className={`px-7 py-2.5 rounded-full text-xs font-mono uppercase tracking-[0.18em] transition-all duration-300 cursor-pointer ${
                  interviewWrapped
                    ? "bg-[#EAE3D2] text-[#070709] font-medium hover:bg-white shadow-[0_8px_24px_-8px_rgba(234,227,210,0.4)]"
                    : "border border-white/[0.14] bg-white/[0.04] text-white hover:border-[#EAE3D2]/50 hover:bg-white/[0.08]"
                }`}
              >
                {t.endSession}
              </button>
            )}
          </div>
        </section>

        {!isCallActive && (
          <section className="border-t border-white/[0.07] pt-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-mono uppercase tracking-[0.24em] text-zinc-500">
                {t.historyTitle}
              </h3>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="text-[11px] font-mono text-zinc-500 hover:text-white transition cursor-pointer"
                >
                  {t.clearHistory}
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-zinc-500 font-light">{t.historyEmpty}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {history.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-4 text-xs space-y-1 transition-all duration-300 hover:border-white/[0.14]"
                  >
                    <div className="flex items-center justify-between font-mono tabular-nums">
                      <span className="text-white">
                        {rec.roleCode} · {rec.mode.toUpperCase()}
                      </span>
                      <span className="text-[#EAE3D2]">{rec.score}/100</span>
                    </div>
                    <p className="text-[11px] text-zinc-500 font-light">
                      {rec.levelLabel} · {rec.niche.toUpperCase()}
                    </p>
                    <p className="text-[10px] font-mono tabular-nums text-zinc-600 pt-0.5">
                      {rec.turns} turns · {rec.duration} · {rec.createdAt}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}