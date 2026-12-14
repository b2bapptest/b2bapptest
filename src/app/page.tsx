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
  28, 52, 76, 44, 88, 64, 38, 92, 58, 74, 42, 84, 60, 34, 78, 54, 86, 46, 70, 36,
  68, 48, 80, 32,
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
          turnHints: [
            {
              techniqueName: "CAR Bridge (Context -> Action -> Result)",
              objective: {
                es: "Conectar tu ritmo y manejo de objeciones en BPO con el descubrimiento de dolor en B2B.",
                en: "Bridge BPO call stamina and objection handling to B2B pain discovery.",
              },
              guidingQuestion: {
                es: "¿Qué hábito de tu etapa BPO ya dominas y cómo lo enfocas en generar conversaciones B2B?",
                en: "Which BPO habit do you already own, and how do you angle it toward B2B conversations?",
              },
            },
            {
              techniqueName: "Peer-to-Peer Reframing",
              objective: {
                es: "Mostrar naturalidad consultiva en lugar de tono de guion rígido.",
                en: "Show conversational peer composure instead of a rigid call script.",
              },
              guidingQuestion: {
                es: "¿Cómo hablas como par de negocio en vez de recitar un discurso memorizado?",
                en: "How do you speak as a business peer rather than reciting a memorized pitch?",
              },
            },
            {
              techniqueName: "Cadence & Next-Step Ownership",
              objective: {
                es: "Demostrar constancia diaria y cierre claro hacia una conversación de valor.",
                en: "Show daily discipline and clear ownership of next steps.",
              },
              guidingQuestion: {
                es: "¿Cómo organizas tu rutina diaria y qué siguiente paso propones al cerrar?",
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
          turnHints: [
            {
              techniqueName: "Trigger + Multi-Touch + Contrast",
              objective: {
                es: "Mostrar criterio comercial en secuencias y respuesta serena ante el rechazo ejecutivo.",
                en: "Show commercial rigor on sequences and calm handling of executive brush-offs.",
              },
              guidingQuestion: {
                es: "¿Cómo combinas señales de negocio, multicanal y calma al recibir un 'no' rápido?",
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
                es: "¿Qué pregunta abre conversación sin chocar de frente con su proveedor actual?",
                en: "What question opens dialogue without clashing head-on with their incumbent?",
              },
            },
            {
              techniqueName: "Funnel Diagnosis & Iteration",
              objective: {
                es: "Hablar con precisión de conversión, cuellos de botella y ajuste de hábitos.",
                en: "Speak clearly about conversion bottlenecks and disciplined iteration.",
              },
              guidingQuestion: {
                es: "¿Qué métrica ajustaste y qué cambió en tu tasa de reuniones o cuota?",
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
              techniqueName: "Strategic Boundary Setting",
              objective: {
                es: "Resolver lo urgente sin quedarte atrapado solo en soporte operativo.",
                en: "Address immediate needs while elevating into strategic planning.",
              },
              guidingQuestion: {
                es: "¿Cómo reencuadras una petición operativa hacia metas de negocio y plan?",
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
              techniqueName: "Multi-Threaded Risk Playbook",
              objective: {
                es: "Activar otros stakeholders y escalar con estructura antes de que avance el riesgo.",
                en: "Engage secondary champions and execute a structured escalation.",
              },
              guidingQuestion: {
                es: "¿A quién involucras y qué paso das cuando el sponsor deja de responder?",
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
      "Interfaz en español o inglés. Contraparte simulada siempre en inglés US.",
    langLabel: "Idioma",
    roleMenuLabel: "Rol",
    comingSoonBadge: "Coming Soon",
    comingSoonSub: "Más roles B2B en camino",
    levelLabel: "Nivel",
    levelBpoToB2b: "BPO -> B2B",
    levelBpoToB2bSub: "Salto desde BPO o soporte hacia B2B",
    levelRoleSpecific: "Role-Specific",
    levelRoleSpecificSub: "Práctica enfocada en el rol",
    modeLabel: "Formato",
    modeInterview: "Interview",
    modeInterviewSub: "Entrevista con líder US",
    modeMockCall: "Mock Call",
    modeMockCallSub: "Llamada simulada US",
    status: "Estado",
    inCall: "En vivo",
    listeningSignal: "Escuchando tu voz",
    aiSpeakingSignal: "Respondiendo",
    ready: "Listo",
    startSession: "Iniciar",
    endSession: "Finalizar y evaluar",
    resetSession: "Reiniciar",
    transcriptTitle: "Transcripción · US English",
    inputPlaceholder: "Habla con el micrófono o escribe tu respuesta en inglés...",
    micStart: "Hablar (EN)",
    micStop: "Detener",
    micListeningHint: "Escuchando en inglés US... habla claro y luego envía.",
    micErrorHint: "No se pudo capturar audio. Revisa el permiso del micrófono.",
    sendBtn: "Enviar",
    youLabel: "Tú",
    aiTyping: "Contraparte US respondiendo...",
    hintToggle: "Ver pista",
    hintHide: "Ocultar pista",
    hintTechniqueLabel: "Marco",
    hintObjectiveLabel: "Objetivo",
    hintQuestionLabel: "Pregunta guía",
    feedbackTitle: "Coaching · SBI + Feedforward",
    scoreLabel: "Puntaje",
    turnsLabel: "Turnos",
    durationLabel: "Tiempo",
    clarityLabel: "Vocabulario",
    criteriaStructure: "Estructura",
    criteriaNextSteps: "Siguiente paso",
    criteriaTone: "Tono",
    coachingAffirmationTitle: "Puntos destacados",
    coachingFeedforwardTitle: "Próximo ajuste",
    modelReplyTitle: "Ejemplo de referencia (US English)",
    noTurnsWarning:
      "Envía al menos 1 o 2 respuestas para generar el análisis de coaching.",
    historyTitle: "Historial reciente",
    historyEmpty: "Sin sesiones guardadas todavía.",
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
    listeningSignal: "Listening to you",
    aiSpeakingSignal: "Responding",
    ready: "Ready",
    startSession: "Start",
    endSession: "End & evaluate",
    resetSession: "Reset",
    transcriptTitle: "Transcript · US English",
    inputPlaceholder: "Speak with the mic or type your reply in English...",
    micStart: "Speak (EN)",
    micStop: "Stop",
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
    feedbackTitle: "Coaching · SBI + Feedforward",
    scoreLabel: "Score",
    turnsLabel: "Turns",
    durationLabel: "Time",
    clarityLabel: "Vocabulary",
    criteriaStructure: "Structure",
    criteriaNextSteps: "Next step",
    criteriaTone: "Tone",
    coachingAffirmationTitle: "Highlights",
    coachingFeedforwardTitle: "Next-round feedforward",
    modelReplyTitle: "Reference reply (US English)",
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

  // Estados para dictado por micrófono (Web Speech API)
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

  const handleEndSession = () => {
    stopRecording();
    setIsCallActive(false);
    setIsAiThinking(false);
    setShowSummary(true);
    saveSessionToHistory(score, userResponses.length, seconds);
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

  const structureStatus =
    avgWords >= 10 && avgWords <= 45
      ? uiLang === "es"
        ? `Equilibrada (~${avgWords} pal.)`
        : `Balanced (~${avgWords} wds)`
      : avgWords === 0
      ? "—"
      : avgWords < 10
      ? uiLang === "es"
        ? `Corta (~${avgWords} pal.)`
        : `Brief (~${avgWords} wds)`
      : uiLang === "es"
      ? `Extensa (~${avgWords} pal.)`
      : `Long (~${avgWords} wds)`;

  const nextStepsStatus =
    matchedActions.length > 0
      ? uiLang === "es"
        ? "Claro"
        : "Clear"
      : uiLang === "es"
      ? "Por reforzar"
      : "Needs close";

  const toneStatus =
    matchedEmpathy.length > 0
      ? uiLang === "es"
        ? "Empático"
        : "Empathetic"
      : uiLang === "es"
      ? "Directo"
      : "Direct";

  const affirmations: string[] = [];
  const feedforwards: string[] = [];

  if (userResponses.length >= 2) {
    affirmations.push(
      uiLang === "es"
        ? `Mantuviste ${userResponses.length} turnos con buena continuidad.`
        : `Held ${userResponses.length} turns with steady momentum.`
    );
  } else if (userResponses.length === 1) {
    affirmations.push(
      uiLang === "es"
        ? "Abriste el escenario y respondiste al planteamiento inicial."
        : "Opened the scenario and answered the prompt."
    );
    feedforwards.push(
      uiLang === "es"
        ? "Prueba completar 2 o 3 turnos para entrenar objeciones y cierre."
        : "Try 2–3 turns next time to practice follow-ups and closing."
    );
  }

  if (matchedKeywords.length >= 2) {
    affirmations.push(
      uiLang === "es"
        ? `Usaste vocabulario clave (${matchedKeywords.slice(0, 3).join(", ")}).`
        : `Used role keywords (${matchedKeywords.slice(0, 3).join(", ")}).`
    );
  } else if (userResponses.length > 0) {
    feedforwards.push(
      uiLang === "es"
        ? `Suma términos del escenario como ${currentSession.keywords.slice(0, 3).join(", ")}.`
        : `Weave in scenario terms like ${currentSession.keywords.slice(0, 3).join(", ")}.`
    );
  }

  if (matchedActions.length > 0) {
    affirmations.push(
      uiLang === "es"
        ? "Propusiste un siguiente paso concreto."
        : "Proposed a clear next step."
    );
  } else if (userResponses.length > 0) {
    feedforwards.push(
      uiLang === "es"
        ? "Cierra con un siguiente paso concreto (fecha, revisión o plan)."
        : "Close with a concrete next step (slot, check-in, or plan)."
    );
  }

  if (avgWords > 0 && (avgWords < 10 || avgWords > 45)) {
    feedforwards.push(
      uiLang === "es"
        ? avgWords < 10
          ? "Apunta a 12–30 palabras para sumar contexto y resultado."
          : "En llamadas US rinde más ir al grano (15–35 palabras)."
        : avgWords < 10
        ? "Aim for 12–30 words to pair context with outcome."
        : "In US calls, tighter answers (15–35 words) hit sharper."
    );
  }

  if (affirmations.length === 0 && userResponses.length > 0) {
    affirmations.push(
      uiLang === "es"
        ? "Completaste la práctica manteniendo el inglés US."
        : "Completed the round in US English."
    );
  }

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignorar errores
    }
  };

  return (
    <main className="min-h-screen bg-[#050505] text-zinc-100 px-6 py-12 md:px-12 selection:bg-white selection:text-black">
      <div className="max-w-3xl mx-auto space-y-12">
        {/* Encabezado limpio + selector de idioma */}
        <header className="flex flex-wrap items-center justify-between gap-6 border-b border-zinc-900 pb-7">
          <div className="space-y-1.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-zinc-500">
              {t.brand}
            </p>
            <h1 className="text-2xl md:text-3xl font-light tracking-tight text-white">
              {t.title}
            </h1>
            <p className="text-sm text-zinc-400 font-light">{t.subtitle}</p>
          </div>

          <div className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-950 p-1">
            <button
              type="button"
              onClick={() => setUiLang("es")}
              className={`px-3.5 py-1 rounded-full text-xs font-mono transition cursor-pointer ${
                uiLang === "es"
                  ? "bg-white text-black font-medium"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setUiLang("en")}
              className={`px-3.5 py-1 rounded-full text-xs font-mono transition cursor-pointer ${
                uiLang === "en"
                  ? "bg-white text-black font-medium"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              EN
            </button>
          </div>
        </header>

        {/* Menú de Rol: BDR, CSM y Coming Soon */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-500">
              {t.roleMenuLabel}
            </span>
            <span className="text-xs text-zinc-400 font-light">
              {currentRole.name[uiLang]}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                  className={`group text-left px-5 py-4 rounded-xl border transition cursor-pointer ${
                    active
                      ? "border-white/90 bg-zinc-900/70"
                      : "border-zinc-900 bg-zinc-950/60 hover:border-zinc-800"
                  } disabled:opacity-45`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-mono tracking-wider text-white">
                      {role.code}
                    </span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition ${
                        active ? "bg-white" : "bg-zinc-800 group-hover:bg-zinc-600"
                      }`}
                    />
                  </div>
                  <p className="text-xs text-zinc-400 font-light mt-2 line-clamp-2 leading-relaxed">
                    {role.summary[uiLang]}
                  </p>
                </button>
              );
            })}

            {/* Opción Coming Soon en el menú */}
            <div
              aria-disabled="true"
              className="text-left px-5 py-4 rounded-xl border border-dashed border-zinc-800/80 bg-zinc-950/25 select-none"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-mono tracking-wider text-zinc-500">
                  MORE ROLES
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border border-zinc-800 text-zinc-400">
                  {t.comingSoonBadge}
                </span>
              </div>
              <p className="text-xs text-zinc-500 font-light mt-2 leading-relaxed">
                {t.comingSoonSub}
              </p>
            </div>
          </div>
        </section>

        {/* Controles minimalistas: Nivel y Formato */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-500 block">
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
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                  selectedLevel === "bpo_to_b2b"
                    ? "border-white/90 bg-zinc-900/70"
                    : "border-zinc-900 bg-zinc-950/60 hover:border-zinc-800"
                } disabled:opacity-45`}
              >
                <span className="text-xs font-medium text-white block">
                  {t.levelBpoToB2b}
                </span>
                <span className="text-[11px] text-zinc-400 font-light block mt-0.5">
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
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                  selectedLevel === "role_specific"
                    ? "border-white/90 bg-zinc-900/70"
                    : "border-zinc-900 bg-zinc-950/60 hover:border-zinc-800"
                } disabled:opacity-45`}
              >
                <span className="text-xs font-medium text-white block">
                  {t.levelRoleSpecific}
                </span>
                <span className="text-[11px] text-zinc-400 font-light block mt-0.5">
                  {t.levelRoleSpecificSub}
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-500 block">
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
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                  selectedMode === "interview"
                    ? "border-white/90 bg-zinc-900/70"
                    : "border-zinc-900 bg-zinc-950/60 hover:border-zinc-800"
                } disabled:opacity-45`}
              >
                <span className="text-xs font-medium text-white block">
                  {t.modeInterview}
                </span>
                <span className="text-[11px] text-zinc-400 font-light block mt-0.5">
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
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                  selectedMode === "mock_call"
                    ? "border-white/90 bg-zinc-900/70"
                    : "border-zinc-900 bg-zinc-950/60 hover:border-zinc-800"
                } disabled:opacity-45`}
              >
                <span className="text-xs font-medium text-white block">
                  {t.modeMockCall}
                </span>
                <span className="text-[11px] text-zinc-400 font-light block mt-0.5">
                  {t.modeMockCallSub}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Cabina de sesión con ondas de audio minimalistas */}
        <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-900 pb-5">
            <div className="space-y-1">
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500">
                {currentRole.code} · {levelBadge} · {currentSession.counterpartRole}
              </p>
              <h2 className="text-lg md:text-xl font-normal text-white">
                {currentSession.title[uiLang]}
              </h2>
              <p className="text-xs md:text-sm text-zinc-400 font-light">
                {currentSession.description[uiLang]}
              </p>
            </div>

            <div className="flex items-center gap-2.5 text-xs font-mono">
              <span
                className={`h-2 w-2 rounded-full ${
                  isRecording
                    ? "bg-white animate-ping"
                    : isCallActive
                    ? "bg-white animate-pulse"
                    : "bg-zinc-700"
                }`}
              />
              <span className="text-zinc-300">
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

          {/* Barra de ondas de audio sutil y dinámica */}
          <div className="rounded-xl border border-zinc-900 bg-black/80 px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500 shrink-0">
              US · EN
            </span>

            <div
              aria-hidden="true"
              className="flex items-center justify-center gap-1 h-7 flex-1 max-w-md"
            >
              {WAVE_BAR_HEIGHTS.map((baseHeight, index) => {
                const activeScale =
                  isRecording || isAiThinking ? 1 : isCallActive ? 0.65 : 0.25;
                const heightPx = Math.max(
                  4,
                  Math.round(baseHeight * 0.26 * activeScale)
                );
                return (
                  <span
                    key={index}
                    style={{
                      height: `${heightPx}px`,
                      animationDelay: `${(index % 6) * 110}ms`,
                    }}
                    className={`w-[2px] rounded-full transition-all duration-300 ${
                      isRecording || isAiThinking
                        ? "bg-white animate-pulse"
                        : isCallActive
                        ? "bg-zinc-300 animate-pulse"
                        : "bg-zinc-700"
                    }`}
                  />
                );
              })}
            </div>

            <span className="text-[11px] font-mono text-zinc-500 shrink-0">
              {formatTime(seconds)}
            </span>
          </div>

          {/* Apertura o transcripción */}
          {!isCallActive && messages.length === 0 ? (
            <div className="rounded-xl border border-zinc-900 bg-black/70 p-5 space-y-1.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-zinc-500">
                {currentSession.counterpartRole}
              </p>
              <p className="text-sm md:text-base text-zinc-200 font-light leading-relaxed">
                &ldquo;{currentSession.openingLineEn}&rdquo;
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500">
                  {t.transcriptTitle}
                </span>
                {isCallActive && activeHint && (
                  <button
                    type="button"
                    onClick={() => setShowHint((prev) => !prev)}
                    className="text-xs font-mono text-zinc-400 hover:text-white transition cursor-pointer"
                  >
                    {showHint ? t.hintHide : t.hintToggle}
                  </button>
                )}
              </div>

              {isCallActive && showHint && activeHint && (
                <div className="rounded-xl border border-zinc-800 bg-black/90 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-zinc-500">
                      {t.hintTechniqueLabel}
                    </span>
                    <span className="font-mono text-zinc-200">
                      {activeHint.techniqueName}
                    </span>
                  </div>
                  <p className="text-zinc-300 font-light">
                    <span className="text-zinc-500">{t.hintObjectiveLabel}: </span>
                    {activeHint.objective[uiLang]}
                  </p>
                  <p className="text-zinc-400 font-light">
                    <span className="text-zinc-500">{t.hintQuestionLabel}: </span>
                    {activeHint.guidingQuestion[uiLang]}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-zinc-900 bg-black/80 p-4 md:p-5 max-h-72 overflow-y-auto space-y-4">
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
                      <span className="text-[10px] font-mono text-zinc-700">
                        {msg.timestamp}
                      </span>
                    </div>
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        msg.sender === "user"
                          ? "bg-white text-black font-normal"
                          : "bg-zinc-900/90 text-zinc-200 border border-zinc-800/80 font-light"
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
                <div className="space-y-2">
                  <form onSubmit={handleSendMessage} className="flex flex-wrap sm:flex-nowrap gap-2">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={toggleRecording}
                        disabled={isAiThinking}
                        className={`px-4 py-3 rounded-xl border text-xs font-mono uppercase tracking-wider transition flex items-center justify-center gap-2 shrink-0 cursor-pointer ${
                          isRecording
                            ? "border-white bg-white text-black font-medium"
                            : "border-zinc-800 bg-zinc-900/80 text-zinc-200 hover:border-zinc-600"
                        } disabled:opacity-35`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isRecording ? "bg-black animate-ping" : "bg-zinc-400"
                          }`}
                        />
                        {isRecording ? t.micStop : t.micStart}
                      </button>
                    )}

                    <input
                      type="text"
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      placeholder={t.inputPlaceholder}
                      className="flex-1 rounded-xl border border-zinc-800 bg-black px-4 py-3 text-sm text-white placeholder-zinc-600 outline-none focus:border-zinc-500 transition"
                    />

                    <button
                      type="submit"
                      disabled={!userInput.trim() || isAiThinking}
                      className="px-5 py-3 rounded-xl bg-white text-black text-xs font-mono uppercase tracking-wider hover:bg-zinc-200 transition disabled:opacity-35 shrink-0 cursor-pointer"
                    >
                      {t.sendBtn}
                    </button>
                  </form>

                  {isRecording && (
                    <p className="text-[11px] font-mono text-zinc-400">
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

          {/* Coaching + Diagnóstico */}
          {showSummary && (
            <div className="rounded-2xl border border-zinc-800 bg-black/70 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-900 pb-3">
                <h3 className="text-xs font-mono uppercase tracking-[0.2em] text-white">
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
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="rounded-xl border border-zinc-900 bg-zinc-950 p-3">
                      <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                        {t.scoreLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-0.5 block">
                        {score}/100
                      </span>
                    </div>
                    <div className="rounded-xl border border-zinc-900 bg-zinc-950 p-3">
                      <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                        {t.turnsLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-0.5 block">
                        {userResponses.length}
                      </span>
                    </div>
                    <div className="rounded-xl border border-zinc-900 bg-zinc-950 p-3">
                      <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                        {t.durationLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-0.5 block">
                        {formatTime(seconds)}
                      </span>
                    </div>
                    <div className="rounded-xl border border-zinc-900 bg-zinc-950 p-3">
                      <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                        {t.clarityLabel}
                      </span>
                      <span className="text-lg font-mono text-white mt-0.5 block">
                        {matchedKeywords.length}/{currentSession.keywords.length}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="rounded-xl border border-zinc-900 bg-zinc-950/70 p-3">
                      <span className="text-[10px] font-mono text-zinc-500 block">
                        {t.criteriaStructure}
                      </span>
                      <span className="text-zinc-200 font-light mt-0.5 block">
                        {structureStatus}
                      </span>
                    </div>
                    <div className="rounded-xl border border-zinc-900 bg-zinc-950/70 p-3">
                      <span className="text-[10px] font-mono text-zinc-500 block">
                        {t.criteriaNextSteps}
                      </span>
                      <span className="text-zinc-200 font-light mt-0.5 block">
                        {nextStepsStatus}
                      </span>
                    </div>
                    <div className="rounded-xl border border-zinc-900 bg-zinc-950/70 p-3">
                      <span className="text-[10px] font-mono text-zinc-500 block">
                        {t.criteriaTone}
                      </span>
                      <span className="text-zinc-200 font-light mt-0.5 block">
                        {toneStatus}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {affirmations.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-300">
                          {t.coachingAffirmationTitle}
                        </p>
                        <ul className="space-y-1 text-xs text-zinc-400 font-light list-disc list-inside">
                          {affirmations.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {feedforwards.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-300">
                          {t.coachingFeedforwardTitle}
                        </p>
                        <ul className="space-y-1 text-xs text-zinc-400 font-light list-disc list-inside">
                          {feedforwards.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="rounded-xl border border-zinc-900 bg-zinc-950 p-4 space-y-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  {t.modelReplyTitle}
                </p>
                <p className="text-xs md:text-sm text-zinc-300 font-light leading-relaxed">
                  &ldquo;{currentSession.sampleStrongReplyEn}&rdquo;
                </p>
              </div>
            </div>
          )}

          {/* Botón de acción principal */}
          <div className="flex items-center justify-end pt-1">
            {!isCallActive ? (
              <button
                type="button"
                onClick={handleStartSession}
                className="px-6 py-2.5 rounded-full bg-white text-black text-xs font-mono uppercase tracking-wider hover:bg-zinc-200 transition cursor-pointer"
              >
                {showSummary ? t.resetSession : t.startSession}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEndSession}
                className="px-6 py-2.5 rounded-full border border-zinc-700 bg-zinc-900 text-white text-xs font-mono uppercase tracking-wider hover:bg-zinc-800 transition cursor-pointer"
              >
                {t.endSession}
              </button>
            )}
          </div>
        </section>

        {/* Historial discreto */}
        <section className="border-t border-zinc-900 pt-8 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-500">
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
                  className="rounded-xl border border-zinc-900 bg-zinc-950/60 p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-white">
                      {rec.roleCode} · {rec.mode.toUpperCase()}
                    </span>
                    <span className="text-zinc-300">{rec.score}/100</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 font-light">
                    {rec.levelLabel}
                  </p>
                  <p className="text-[10px] font-mono text-zinc-600 pt-0.5">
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