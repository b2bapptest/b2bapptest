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
  followUpsEn: string[];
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

type SessionRecord = {
  id: string;
  roleCode: string;
  levelLabel: string;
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

const STORAGE_KEY = "bdr_csm_voice_trainer_history_v1";

const WAVE_BAR_HEIGHTS = [
  22, 44, 68, 38, 82, 56, 32, 88, 50, 66, 36, 78, 54, 28, 72, 46, 80, 40, 62, 30,
  60, 42, 74, 26,
];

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
            es: "Como traducir experiencia en BPO, metricas y manejo de objeciones hacia prospeccion B2B en EE. UU.",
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
          turnHints: [
            {
              techniqueName: "CAR Bridge (Context -> Action -> Result)",
              objective: {
                es: "Conectar tu ritmo y manejo de objeciones en BPO con el descubrimiento de dolor en B2B.",
                en: "Bridge BPO call stamina and objection handling to B2B pain discovery.",
              },
              guidingQuestion: {
                es: "¿Que habito de tu etapa BPO ya dominas y como lo enfocas en generar conversaciones B2B?",
                en: "Which BPO habit do you already own, and how do you angle it toward B2B conversations?",
              },
            },
            {
              techniqueName: "Peer-to-Peer Reframing",
              objective: {
                es: "Mostrar naturalidad consultiva en lugar de tono de guion rigido.",
                en: "Show conversational peer composure instead of a rigid call script.",
              },
              guidingQuestion: {
                es: "¿Como hablas como par de negocio en vez de recitar un discurso memorizado?",
                en: "How do you speak as a business peer rather than reciting a memorized pitch?",
              },
            },
            {
              techniqueName: "Cadence & Next-Step Ownership",
              objective: {
                es: "Demostrar constancia diaria y cierre claro hacia una conversacion de valor.",
                en: "Show daily discipline and clear ownership of next steps.",
              },
              guidingQuestion: {
                es: "¿Como organizas tu rutina diaria y que siguiente paso propones al cerrar?",
                en: "How do you structure daily execution and propose a clear next step?",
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
            "My BPO background built strong call stamina, fast objection handling, and metric discipline—now I pair that with business-pain discovery and clear next steps to book B2B meetings.",
        },
        mock_call: {
          title: {
            es: "BPO -> B2B · Mock Call BDR",
            en: "BPO -> B2B · BDR Mock Call",
          },
          description: {
            es: "Llamada en frio B2B evitando tono de call center tradicional y enfocandote en relevancia de negocio.",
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
                es: "¿Como validas su franqueza y pides permiso corto sin sonar a call center tradicional?",
                en: "How do you acknowledge their candor and earn brief permission without sounding scripted?",
              },
            },
            {
              techniqueName: "Contrast & Hypothesis Question",
              objective: {
                es: "Retar con respeto el 'estamos bien asi' planteando una hipotesis de mejora.",
                en: "Gently challenge 'status quo' with a hypothesis around operational friction.",
              },
              guidingQuestion: {
                es: "¿Que friccion oculta suele aparecer en equipos que creen tenerlo resuelto?",
                en: "What hidden friction often shows up for teams that feel set with their current setup?",
              },
            },
            {
              techniqueName: "Low-Friction Micro-Commitment",
              objective: {
                es: "Concretar un espacio breve y claro sin presionar de mas.",
                en: "Lock in a low-friction, time-bound next step.",
              },
              guidingQuestion: {
                es: "¿Como defines la duracion, el proposito y el cierre de esa reunion breve?",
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
            es: "Secuencias multicanal, calificacion BANT/MEDDIC, desbloqueo de VPs y ejecucion de cuota.",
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
          turnHints: [
            {
              techniqueName: "Trigger + Multi-Touch + Contrast",
              objective: {
                es: "Mostrar criterio comercial en secuencias y respuesta serena ante el rechazo ejecutivo.",
                en: "Show commercial rigor on sequences and calm handling of executive brush-offs.",
              },
              guidingQuestion: {
                es: "¿Como combinas senales de negocio, multicanal y calma al recibir un 'no' rapido?",
                en: "How do you pair trigger signals, multi-touch outreach, and composure on a brush-off?",
              },
            },
            {
              techniqueName: "Label & Curiosity Pivot",
              objective: {
                es: "No debatir 'ya tenemos proveedor'; abrir curiosidad sobre brechas reales.",
                en: "Avoid arguing over incumbents; pivot with curiosity into gaps.",
              },
              guidingQuestion: {
                es: "¿Que pregunta abre conversacion sin chocar de frente con su proveedor actual?",
                en: "What question opens dialogue without clashing head-on with their incumbent?",
              },
            },
            {
              techniqueName: "Funnel Diagnosis & Iteration",
              objective: {
                es: "Hablar con precision de conversion, cuellos de botella y ajuste de habitos.",
                en: "Speak clearly about conversion bottlenecks and disciplined iteration.",
              },
              guidingQuestion: {
                es: "¿Que metrica ajustaste y que cambio en tu tasa de reuniones o cuota?",
                en: "Which conversion lever did you adjust, and what shifted in your pipeline?",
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
            "I run short multi-touch sequences tied to trigger events, acknowledge their current setup, ask where it falls short on speed or visibility, and push for a focused discovery call.",
        },
        mock_call: {
          title: {
            es: "Role-Specific · Mock Call BDR (Cold / Discovery)",
            en: "Role-Specific · BDR Mock Call (Cold / Discovery)",
          },
          description: {
            es: "Llamada en frio con prospecto US ocupado: gana 30 segundos, detecta dolor y agenda reunion.",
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
                es: "¿Como dices quien eres, por que llamas y que problema operativo atacas en 2 frases?",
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
                es: "¿Que pregunta corta te ayuda a confirmar si el problema duele de verdad?",
                en: "What sharp question confirms whether the bottleneck truly costs them time or money?",
              },
            },
            {
              techniqueName: "Clear Calendar Close",
              objective: {
                es: "Confirmar dia, hora corta y objetivo concreto de la llamada siguiente.",
                en: "Confirm a short slot, clear agenda, and concrete next step.",
              },
              guidingQuestion: {
                es: "¿Como cierras para que la invitacion de calendario tenga proposito claro?",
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
      es: "Retencion de cuentas, QBRs, adopcion de producto y prevencion de churn con clientes US.",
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
            es: "Como pasar de resolucion reactiva o retencion en BPO a gestion proactiva de cuentas B2B.",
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
          turnHints: [
            {
              techniqueName: "Reactive-to-Proactive Shift",
              objective: {
                es: "Valorar tu agilidad resolutiva y sumarle anticipacion, adopcion y ROI.",
                en: "Pair fast issue resolution with proactive adoption and ROI tracking.",
              },
              guidingQuestion: {
                es: "¿Como pasas de apagar incendios a prevenir problemas antes de que ocurran?",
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
                es: "¿Que informacion o reunion preparas para que el sponsor vea retorno real?",
                en: "How do you align daily team wins with executive ROI?",
              },
            },
            {
              techniqueName: "Strategic Boundary Setting",
              objective: {
                es: "Resolver lo urgente sin quedarte atrapado solo en soporte operativo.",
                en: "Address immediate needs while elevating into strategic planning.",
              },
              guidingQuestion: {
                es: "¿Como reencuadras una peticion operativa hacia metas de negocio y plan?",
                en: "How do you reframe a support request around business goals and a plan?",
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
            es: "Llamada con cliente B2B en EE. UU. que ve el servicio como soporte basico y duda de su valor.",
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
                es: "Aceptar su percepcion sin justificarte a la defensiva y abrir espacio a metas de negocio.",
                en: "Validate their perspective calmly and pivot toward business outcomes.",
              },
              guidingQuestion: {
                es: "¿Como reconoces su percepcion y preguntas que resultado esperan este trimestre?",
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
                es: "¿Que flujo concreto activarias primero para que vean un resultado rapido?",
                en: "Which workflow would you prioritize first to show fast, tangible value?",
              },
            },
            {
              techniqueName: "Mutual Action & Check-In",
              objective: {
                es: "Dejar acordado el plan, el resumen escrito y la proxima revision.",
                en: "Confirm the action items, written recap, and follow-up check-in.",
              },
              guidingQuestion: {
                es: "¿Que acordaste enviar y cuando revisan el avance juntos?",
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
            es: "Cuentas en riesgo, multithreading con stakeholders, expansion y playbooks de renovacion.",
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
          turnHints: [
            {
              techniqueName: "Risk Diagnosis -> Success Plan -> ROI",
              objective: {
                es: "Mostrar diagnostico de raiz, plan de adopcion y cierre con impacto en retencion.",
                en: "Show root-cause diagnosis, adoption plan, and retention impact.",
              },
              guidingQuestion: {
                es: "¿Como identificas donde se freno la adopcion y que plan ejecutas con el equipo?",
                en: "How do you pinpoint adoption friction and align a recovery plan?",
              },
            },
            {
              techniqueName: "Earned Expansion Timing",
              objective: {
                es: "Proponer expansion solo cuando hay valor comprobado y necesidad real del cliente.",
                en: "Frame expansion around proven value and organic client demand.",
              },
              guidingQuestion: {
                es: "¿Que senal de exito previo valida abrir una conversacion de expansion?",
                en: "What usage or value milestone makes an expansion conversation natural?",
              },
            },
            {
              techniqueName: "Multi-Threaded Risk Playbook",
              objective: {
                es: "Activar otros stakeholders y escalar con estructura antes de que avance el riesgo.",
                en: "Engage secondary champions and execute a structured escalation.",
              },
              guidingQuestion: {
                es: "¿A quien involucras y que paso das cuando el sponsor deja de responder?",
                en: "Who do you engage, and what step do you take when a sponsor goes quiet?",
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
            es: "Llamada con cliente US cuestionando el ROI antes de renovar: estabiliza adopcion y define plan.",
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
                es: "Agradecer la transparencia y preguntar que evidencia necesita su direccion para renovar.",
                en: "Thank their candor and uncover what proof leadership needs for renewal.",
              },
              guidingQuestion: {
                es: "¿Como validas su franqueza y preguntas que metrica o resultado falta demostrar?",
                en: "How do you validate their honesty and ask what proof leadership needs?",
              },
            },
            {
              techniqueName: "Fast Enablement Plan",
              objective: {
                es: "Proponer una accion corta y practica para destrabar el modulo clave.",
                en: "Propose a focused, fast enablement step for the underused module.",
              },
              guidingQuestion: {
                es: "¿Que dinamica corta propones para activar a los managers sin quitarles horas?",
                en: "What brief enablement step helps managers adopt the module quickly?",
              },
            },
            {
              techniqueName: "ROI Summary & Calendar Lock",
              objective: {
                es: "Confirmar entregable para el VP, fechas en agenda y revision de metricas.",
                en: "Confirm the VP summary, calendar holds, and metric review.",
              },
              guidingQuestion: {
                es: "¿Como cierras el compromiso de fechas y revision de resultados?",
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
    title: "Entrenador de Conversacion",
    subtitle:
      "Interfaz en espanol o ingles. Contraparte simulada siempre en ingles US.",
    langLabel: "Idioma",
    roleMenuLabel: "Rol",
    comingSoonBadge: "Coming Soon",
    comingSoonSub: "Mas roles B2B en camino",
    levelLabel: "Nivel",
    levelBpoToB2b: "BPO -> B2B",
    levelBpoToB2bSub: "Salto desde BPO o soporte hacia B2B",
    levelRoleSpecific: "Role-Specific",
    levelRoleSpecificSub: "Practica enfocada en el rol",
    modeLabel: "Formato",
    modeInterview: "Interview",
    modeInterviewSub: "Entrevista con lider US",
    modeMockCall: "Mock Call",
    modeMockCallSub: "Llamada simulada US",
    status: "Estado",
    inCall: "En vivo",
    listeningSignal: "Escuchando",
    aiSpeakingSignal: "Respondiendo",
    ready: "Listo",
    startSession: "Iniciar",
    endSession: "Finalizar y evaluar",
    resetSession: "Reiniciar",
    transcriptTitle: "Transcripcion · US English",
    inputPlaceholder: "Usa el microfono o escribe tu respuesta en ingles...",
    micAriaStart: "Activar microfono (EN)",
    micAriaStop: "Detener microfono",
    micListeningHint: "Escuchando en ingles US... habla y luego envia.",
    micErrorHint: "No se pudo capturar audio. Revisa el permiso del microfono.",
    sendBtn: "Enviar",
    youLabel: "Tu",
    aiTyping: "Contraparte US respondiendo...",
    hintToggle: "Ver pista",
    hintHide: "Ocultar pista",
    hintTechniqueLabel: "Marco",
    hintObjectiveLabel: "Objetivo",
    hintQuestionLabel: "Pregunta guia",
    feedbackTitle: "Coaching Ejecutivo · BPO -> B2B",
    evaluatingLabel: "Analizando tus respuestas como entrevistador US B2B...",
    scoreLabel: "Puntaje",
    turnsLabel: "Turnos",
    durationLabel: "Tiempo",
    clarityLabel: "Vocabulario",
    overallDiagnosisTitle: "Diagnostico general",
    strengthsTitle: "Puntos fuertes",
    weaknessesTitle: "Puntos debiles y brechas",
    recommendationsTitle: "Recomendaciones extra",
    modelReplyTitle: "Respuesta calibrada High-Ticket (US English)",
    noTurnsWarning:
      "Envia al menos 1 o 2 respuestas para generar el analisis de coaching.",
    historyTitle: "Historial reciente",
    historyEmpty: "Sin sesiones guardadas todavia.",
    clearHistory: "Borrar",
  },
  en: {
    brand: "B2B VOICE STUDIO",
    title: "Conversation Trainer",
    subtitle:
      "Interface in Spanish or English. Simulated counterpart always speaks US English.",
    langLabel: "Language",
    roleMenuLabel: "Role",
    comingSoonBadge: "Coming Soon",
    comingSoonSub: "More B2B roles arriving",
    levelLabel: "Level",
    levelBpoToB2b: "BPO -> B2B",
    levelBpoToB2bSub: "Transitioning from BPO or support to B2B",
    levelRoleSpecific: "Role-Specific",
    levelRoleSpecificSub: "Targeted practice for the role",
    modeLabel: "Format",
    modeInterview: "Interview",
    modeInterviewSub: "US hiring manager interview",
    modeMockCall: "Mock Call",
    modeMockCallSub: "Simulated live US call",
    status: "Status",
    inCall: "Live",
    listeningSignal: "Listening",
    aiSpeakingSignal: "Responding",
    ready: "Ready",
    startSession: "Start",
    endSession: "End & evaluate",
    resetSession: "Reset",
    transcriptTitle: "Transcript · US English",
    inputPlaceholder: "Use the mic or type your reply in English...",
    micAriaStart: "Start microphone (EN)",
    micAriaStop: "Stop microphone",
    micListeningHint: "Listening in US English... speak clearly, then send.",
    micErrorHint: "Could not capture audio. Check microphone permissions.",
    sendBtn: "Send",
    youLabel: "You",
    aiTyping: "US counterpart responding...",
    hintToggle: "Show hint",
    hintHide: "Hide hint",
    hintTechniqueLabel: "Framework",
    hintObjectiveLabel: "Objective",
    hintQuestionLabel: "Guiding question",
    feedbackTitle: "Executive Coaching · BPO -> B2B",
    evaluatingLabel: "Reviewing your responses as a US B2B hiring leader...",
    scoreLabel: "Score",
    turnsLabel: "Turns",
    durationLabel: "Time",
    clarityLabel: "Vocabulary",
    overallDiagnosisTitle: "Overall diagnosis",
    strengthsTitle: "Strengths",
    weaknessesTitle: "Weaknesses & blind spots",
    recommendationsTitle: "Extra recommendations",
    modelReplyTitle: "High-ticket calibrated reply (US English)",
    noTurnsWarning:
      "Send at least 1 or 2 replies to generate a coaching breakdown.",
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

  const [isCallActive, setIsCallActive] = useState<boolean>(false);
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
  const currentRole =
    ROLE_TRACKS.find((role) => role.id === selectedRole) ?? ROLE_TRACKS[0];
  const currentSession = currentRole.levels[selectedLevel][selectedMode];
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
      // Ignorar errores de acceso a localStorage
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
    if (!speechSupported || !isCallActive || isAiThinking) return;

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
    setShowSummary(false);
    setCoachingReport(null);
    setMessages([]);
    setSeconds(0);
    setUserInput("");
    setShowHint(false);
    setMicError(false);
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
    setShowSummary(false);
    setCoachingReport(null);
    setShowHint(false);
    setMicError(false);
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

  const handleEndSession = async () => {
    stopRecording();
    setIsCallActive(false);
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
      // Fallback silencioso si falla la red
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
    const defaultFollowUpEn =
      currentSession.followUpsEn[
        Math.min(userTurnCount - 1, currentSession.followUpsEn.length - 1)
      ];

    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "chat",
          role: selectedRole,
          level: selectedLevel,
          mode: selectedMode,
          turnIndex: userTurnCount,
          userReply: trimmed,
          history: messages,
          defaultFollowUpEn,
          counterpartRole: currentSession.counterpartRole,
        }),
      });
      const data = (await res.json()) as { replyEn?: string };
      const nextAiLine = data.replyEn?.trim() || defaultFollowUpEn;

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: nextAiLine,
          timestamp: formatTime(seconds + 1),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: defaultFollowUpEn,
          timestamp: formatTime(seconds + 1),
        },
      ]);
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

  return (
    <main className="relative min-h-screen bg-[#070709] text-zinc-100 px-6 py-12 md:px-12 md:py-16 selection:bg-[#EAE3D2] selection:text-[#070709] overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,rgba(234,227,210,0.065),transparent_70%)]"
      />

      <div className="relative max-w-3xl mx-auto space-y-12">
        <header className="flex flex-wrap items-center justify-between gap-6 border-b border-white/[0.07] pb-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#EAE3D2]" />
              <p className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#D8CBB2]/80">
                {t.brand}
              </p>
            </div>
            <h1 className="text-2xl md:text-[34px] font-light tracking-[-0.03em] text-white leading-tight">
              {t.title}
            </h1>
            <p className="text-sm text-zinc-400 font-light max-w-xl leading-relaxed">
              {t.subtitle}
            </p>
          </div>

          <div className="inline-flex items-center rounded-full border border-white/[0.09] bg-white/[0.025] p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setUiLang("es")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition-all duration-300 cursor-pointer ${
                uiLang === "es"
                  ? "bg-[#EAE3D2] text-[#070709] font-medium shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setUiLang("en")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition-all duration-300 cursor-pointer ${
                uiLang === "en"
                  ? "bg-[#EAE3D2] text-[#070709] font-medium shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              EN
            </button>
          </div>
        </header>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[11px] font-mono uppercase tracking-[0.24em] text-zinc-500">
              {t.roleMenuLabel}
            </span>
            <span className="text-xs text-zinc-300/90 font-light">
              {currentRole.name[uiLang]}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {ROLE_TRACKS.map((role) => {
              const active = role.id === selectedRole;
              return (
                <button
                  key={role.id}
                  type="button"
                  disabled={isCallActive}
                  onClick={() => {
                    setSelectedRole(role.id);
                    resetSessionState();
                  }}
                  className={`group text-left px-5 py-4 rounded-2xl border backdrop-blur-md transition-all duration-300 cursor-pointer ${
                    active
                      ? "border-[#EAE3D2]/60 bg-white/[0.05] shadow-[0_14px_34px_-18px_rgba(234,227,210,0.28)]"
                      : "border-white/[0.06] bg-white/[0.015] hover:border-white/[0.16] hover:bg-white/[0.03]"
                  } disabled:opacity-40`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-mono tracking-[0.18em] text-white">
                      {role.code}
                    </span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                        active
                          ? "bg-[#EAE3D2] scale-125"
                          : "bg-zinc-700 group-hover:bg-zinc-500"
                      }`}
                    />
                  </div>
                  <p className="text-xs text-zinc-400 font-light mt-2.5 line-clamp-2 leading-relaxed">
                    {role.summary[uiLang]}
                  </p>
                </button>
              );
            })}

            <div
              aria-disabled="true"
              className="text-left px-5 py-4 rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.01] select-none"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-mono tracking-[0.14em] text-zinc-500">
                  MORE ROLES
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-white/[0.09] text-[#D8CBB2]/75">
                  {t.comingSoonBadge}
                </span>
              </div>
              <p className="text-xs text-zinc-500 font-light mt-2.5 leading-relaxed">
                {t.comingSoonSub}
              </p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <span className="text-[11px] font-mono uppercase tracking-[0.24em] text-zinc-500 block">
              {t.levelLabel}
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isCallActive}
                onClick={() => {
                  setSelectedLevel("bpo_to_b2b");
                  resetSessionState();
                }}
                className={`text-left p-4 rounded-2xl border transition-all duration-300 cursor-pointer ${
                  selectedLevel === "bpo_to_b2b"
                    ? "border-[#EAE3D2]/60 bg-white/[0.05]"
                    : "border-white/[0.06] bg-white/[0.015] hover:border-white/[0.15]"
                } disabled:opacity-40`}
              >
                <span className="text-xs font-medium text-white block">
                  {t.levelBpoToB2b}
                </span>
                <span className="text-[11px] text-zinc-400 font-light block mt-1 leading-snug">
                  {t.levelBpoToB2bSub}
                </span>
              </button>

              <button
                type="button"
                disabled={isCallActive}
                onClick={() => {
                  setSelectedLevel("role_specific");
                  resetSessionState();
                }}
                className={`text-left p-4 rounded-2xl border transition-all duration-300 cursor-pointer ${
                  selectedLevel === "role_specific"
                    ? "border-[#EAE3D2]/60 bg-white/[0.05]"
                    : "border-white/[0.06] bg-white/[0.015] hover:border-white/[0.15]"
                } disabled:opacity-40`}
              >
                <span className="text-xs font-medium text-white block">
                  {t.levelRoleSpecific}
                </span>
                <span className="text-[11px] text-zinc-400 font-light block mt-1 leading-snug">
                  {t.levelRoleSpecificSub}
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="text-[11px] font-mono uppercase tracking-[0.24em] text-zinc-500 block">
              {t.modeLabel}
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isCallActive}
                onClick={() => {
                  setSelectedMode("interview");
                  resetSessionState();
                }}
                className={`text-left p-4 rounded-2xl border transition-all duration-300 cursor-pointer ${
                  selectedMode === "interview"
                    ? "border-[#EAE3D2]/60 bg-white/[0.05]"
                    : "border-white/[0.06] bg-white/[0.015] hover:border-white/[0.15]"
                } disabled:opacity-40`}
              >
                <span className="text-xs font-medium text-white block">
                  {t.modeInterview}
                </span>
                <span className="text-[11px] text-zinc-400 font-light block mt-1 leading-snug">
                  {t.modeInterviewSub}
                </span>
              </button>

              <button
                type="button"
                disabled={isCallActive}
                onClick={() => {
                  setSelectedMode("mock_call");
                  resetSessionState();
                }}
                className={`text-left p-4 rounded-2xl border transition-all duration-300 cursor-pointer ${
                  selectedMode === "mock_call"
                    ? "border-[#EAE3D2]/60 bg-white/[0.05]"
                    : "border-white/[0.06] bg-white/[0.015] hover:border-white/[0.15]"
                } disabled:opacity-40`}
              >
                <span className="text-xs font-medium text-white block">
                  {t.modeMockCall}
                </span>
                <span className="text-[11px] text-zinc-400 font-light block mt-1 leading-snug">
                  {t.modeMockCallSub}
                </span>
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/[0.08] bg-white/[0.02] backdrop-blur-xl p-6 md:p-8 space-y-6 shadow-[0_28px_80px_-34px_rgba(0,0,0,0.9)]">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] pb-5">
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#D8CBB2]/75">
                {currentRole.code} · {levelBadge} · {currentSession.counterpartRole}
              </p>
              <h2 className="text-lg md:text-xl font-normal tracking-[-0.01em] text-white">
                {currentSession.title[uiLang]}
              </h2>
              <p className="text-xs md:text-sm text-zinc-400 font-light leading-relaxed">
                {currentSession.description[uiLang]}
              </p>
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

          <div className="rounded-2xl border border-white/[0.06] bg-black/50 px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-zinc-500 shrink-0">
              US · EN
            </span>

            <div
              aria-hidden="true"
              className="flex items-center justify-center gap-[3px] h-7 flex-1 max-w-md"
            >
              {WAVE_BAR_HEIGHTS.map((baseHeight, index) => {
                const activeScale =
                  isRecording || isAiThinking ? 1 : isCallActive ? 0.62 : 0.22;
                const heightPx = Math.max(
                  3,
                  Math.round(baseHeight * 0.25 * activeScale)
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
            <div className="rounded-2xl border border-white/[0.06] bg-black/45 p-5 md:p-6 space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500">
                {currentSession.counterpartRole}
              </p>
              <p className="text-sm md:text-base text-zinc-100 font-light leading-relaxed">
                &ldquo;{currentSession.openingLineEn}&rdquo;
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-500">
                  {t.transcriptTitle}
                </span>
                {isCallActive && activeHint && (
                  <button
                    type="button"
                    onClick={() => setShowHint((prev) => !prev)}
                    className="text-xs font-mono text-[#D8CBB2]/85 hover:text-[#EAE3D2] transition cursor-pointer"
                  >
                    {showHint ? t.hintHide : t.hintToggle}
                  </button>
                )}
              </div>

              {isCallActive && showHint && activeHint && (
                <div className="rounded-2xl border border-[#EAE3D2]/20 bg-[#EAE3D2]/[0.03] p-4 text-xs space-y-1.5 transition-all duration-300">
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

              <div className="rounded-2xl border border-white/[0.06] bg-black/50 p-4 md:p-5 max-h-72 overflow-y-auto space-y-4">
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
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed transition-all duration-300 ${
                        msg.sender === "user"
                          ? "bg-[#EAE3D2] text-[#070709] font-normal shadow-sm"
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
            <div className="rounded-2xl border border-white/[0.08] bg-black/55 p-6 space-y-6 transition-all duration-300">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3.5">
                <h3 className="text-xs font-mono uppercase tracking-[0.22em] text-[#EAE3D2]">
                  {t.feedbackTitle}
                </h3>
                <span className="text-xs font-mono text-zinc-500">
                  {currentRole.code} · {levelBadge} · {selectedMode.toUpperCase()}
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
                      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 md:p-5 space-y-1.5">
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
                className="px-7 py-2.5 rounded-full border border-white/[0.14] bg-white/[0.04] text-white text-xs font-mono uppercase tracking-[0.18em] hover:border-[#EAE3D2]/50 hover:bg-white/[0.08] transition-all duration-300 cursor-pointer"
              >
                {t.endSession}
              </button>
            )}
          </div>
        </section>

        <section className="border-t border-white/[0.07] pt-8 space-y-4">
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
                    {rec.levelLabel}
                  </p>
                  <p className="text-[10px] font-mono tabular-nums text-zinc-600 pt-0.5">
                    {rec.turns} turns · {rec.duration} · {rec.createdAt}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}