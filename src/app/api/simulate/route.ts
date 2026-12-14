import { NextResponse } from "next/server";

type Message = {
  sender: "ai" | "user";
  text: string;
  timestamp: string;
};

type SimulateRequest = {
  action?: "chat" | "evaluate";
  uiLang?: "es" | "en";
  role: "bdr" | "csm";
  level: "bpo_to_b2b" | "role_specific";
  mode: "interview" | "mock_call";
  turnIndex?: number;
  userReply?: string;
  history: Message[];
  defaultFollowUpEn?: string;
  counterpartRole: string;
  scenarioTitle?: string;
};

type TailoredCoachingReport = {
  overallDiagnosis: string;
  strengths: string[];
  weaknesses: string[];
  extraRecommendations: string[];
  upgradedExampleEn: string;
  source: "openai" | "adaptive_coach";
};

function buildAdaptiveTurnReply(
  userReply: string,
  defaultFollowUpEn: string,
  mode: "interview" | "mock_call",
  turnIndex: number
): string {
  const words = userReply.trim().split(/\s+/).filter(Boolean).length;
  if (words < 6 && turnIndex < 3) {
    const base = defaultFollowUpEn || "How does that impact business outcomes?";
    const lowered = base.charAt(0).toLowerCase() + base.slice(1);
    if (mode === "mock_call") {
      return "That is brief. Give me one concrete example of how that helps my team - " + lowered;
    }
    return "Could you unpack that with a specific example? " + base;
  }
  return defaultFollowUpEn || "Got it. Walk me through your next step.";
}

function buildAdaptiveCoachingReport(body: SimulateRequest): TailoredCoachingReport {
  const isEs = body.uiLang !== "en";
  const userTurns = (body.history || []).filter((m) => m.sender === "user");
  const fullText = userTurns.map((m) => m.text).join(" ");
  const lower = fullText.toLowerCase();

  const totalWords = userTurns.reduce(
    (acc, m) => acc + m.text.trim().split(/\s+/).filter(Boolean).length,
    0
  );
  const avgWords = userTurns.length > 0 ? Math.round(totalWords / userTurns.length) : 0;

  const hasNumbers = /\d+%|\d+\s*(min|minute|day|week|month|call|account|quota|kpi)/i.test(
    fullText
  );
  const hasActionClose =
    /(calendar|thursday|tuesday|friday|15-minute|next week|follow up|book|schedule|invite|review|plan)/i.test(
      lower
    );
  const hasBpoPassiveTone =
    /(sorry for the inconvenience|thank you for calling|how can i help you today|just checking in|i just want to|kind of|maybe)/i.test(
      lower
    );
  const hasConsultativeFraming =
    /(roi|bottleneck|workflow|pipeline|adoption|discovery|impact|metric|outcome|stakeholder|pain)/i.test(
      lower
    );

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const extraRecommendations: string[] = [];

  if (userTurns.length >= 2) {
    strengths.push(
      isEs
        ? "Sostuviste " + userTurns.length + " turnos en ingles US manteniendo el hilo ante objeciones."
        : "Held " + userTurns.length + " turns in US English with steady momentum."
    );
  }

  if (hasConsultativeFraming) {
    strengths.push(
      isEs
        ? "Conectaste tus respuestas con impacto de negocio, procesos o adopcion en lugar de quedarte solo en tareas."
        : "Anchored responses in business impact, workflow, or adoption rather than purely task-level answers."
    );
  } else {
    weaknesses.push(
      isEs
        ? "Falto anclar el impacto comercial (ROI, tiempo ahorrado, pipeline o retencion) en tus respuestas."
        : "Replies stayed too general without tying points to ROI, time saved, pipeline, or retention."
    );
  }

  if (hasActionClose) {
    strengths.push(
      isEs
        ? "Propusiste un siguiente paso concreto (agenda, plan o revision), clave en B2B."
        : "Included a concrete next step (calendar hold, review, or plan), key in B2B."
    );
  } else {
    weaknesses.push(
      isEs
        ? "Falto cerrar con un siguiente paso concreto (fecha corta, revision o acuerdo de accion)."
        : "Missing a concrete closing ask or next step (short slot, recap, or action item)."
    );
  }

  if (hasBpoPassiveTone) {
    weaknesses.push(
      isEs
        ? "Aparecieron expresiones de soporte reactivo o muletillas ('just', 'maybe', 'sorry'). Proyecta tono de par de negocio."
        : "Support fillers or hedging words ('just', 'maybe', 'sorry') appeared. Aim for a peer-to-peer B2B tone."
    );
  }

  if (!hasNumbers) {
    weaknesses.push(
      isEs
        ? "No incluiste cifras ni tiempos concretos. Sumar datos o plazos eleva mucho tu credibilidad en entrevistas high-ticket."
        : "No numbers or timeframes appeared. Adding concrete metrics or timelines sharpens high-ticket credibility."
    );
  } else {
    strengths.push(
      isEs
        ? "Incluiste cifras o tiempos concretos que refuerzan tu argumento."
        : "Included concrete metrics or timeframes to back up your points."
    );
  }

  if (avgWords > 0 && avgWords < 12) {
    weaknesses.push(
      isEs
        ? "Promedio de " + avgWords + " palabras por turno: respuestas cortas pueden sonar poco desarrolladas."
        : "Averaged " + avgWords + " words per turn: brief replies can feel under-developed."
    );
  } else if (avgWords > 48) {
    weaknesses.push(
      isEs
        ? "Promedio de " + avgWords + " palabras por turno: resume en 2 o 3 frases claras y cierra con una pregunta."
        : "Averaged " + avgWords + " words per turn: tighten to 2-3 crisp sentences and ask a clear question."
    );
  }

  if (strengths.length === 0) {
    strengths.push(
      isEs
        ? "Completaste la sesion manteniendo la idea principal en ingles."
        : "Completed the round while keeping your core point clear in English."
    );
  }

  if (weaknesses.length === 0) {
    weaknesses.push(
      isEs
        ? "Puedes afinar aun mas cerrando cada turno con una pregunta de diagnostico."
        : "You can sharpen further by ending turns with a focused diagnostic question."
    );
  }

  if (body.level === "bpo_to_b2b") {
    extraRecommendations.push(
      isEs
        ? "Transicion BPO a B2B: traduce llamadas o tickets a ritmo bajo presion, descubrimiento de dolor y retencion/ingresos."
        : "BPO-to-B2B shift: translate call or ticket resilience into pain discovery, workflow value, and retention or pipeline impact."
    );
  }

  extraRecommendations.push(
    isEs
      ? "Usa 3 pasos: (1) valida en 4 palabras, (2) da el dato o impacto en 1 frase, (3) propón el siguiente paso."
      : "Use 3 beats: (1) validate in 4 words, (2) state business impact in 1 sentence, (3) lock a next step."
  );

  const overallDiagnosis = isEs
    ? "Diagnostico ejecutivo (" +
      body.role.toUpperCase() +
      " · " +
      body.level +
      "): Completaste " +
      userTurns.length +
      " turnos (~" +
      avgWords +
      " palabras/turno). Para destacar en entrevistas o llamadas B2B en EE. UU., conecta cada punto con impacto comercial, datos concretos y un cierre claro."
    : "Executive diagnosis (" +
      body.role.toUpperCase() +
      " · " +
      body.level +
      "): Completed " +
      userTurns.length +
      " turns (~" +
      avgWords +
      " words/turn). Anchor points in business impact, concrete metrics, and a clear next step.";

  const upgradedExampleEn =
    body.role === "bdr"
      ? "My BPO background built high-volume stamina and fast objection handling, which I now pair with pain discovery and clear next steps - if cutting manual handoffs matters this quarter, let's lock a 15-minute intro Thursday."
      : "I combine fast issue resolution from my support background with proactive adoption goals tied to ROI - let's align on two targets today and review progress next Friday.";

  return {
    overallDiagnosis,
    strengths,
    weaknesses,
    extraRecommendations,
    upgradedExampleEn,
    source: "adaptive_coach",
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SimulateRequest;
    const action = body.action || "chat";
    const uiLang = body.uiLang || "es";
    const role = body.role;
    const level = body.level;
    const mode = body.mode;
    const turnIndex = body.turnIndex || 1;
    const userReply = body.userReply || "";
    const history = body.history || [];
    const defaultFollowUpEn = body.defaultFollowUpEn || "";
    const counterpartRole = body.counterpartRole || "US B2B Stakeholder";
    const scenarioTitle = body.scenarioTitle || "";

    const apiKey = process.env.OPENAI_API_KEY;

    if (action === "evaluate") {
      if (!apiKey) {
        return NextResponse.json(buildAdaptiveCoachingReport(body));
      }

      const transcriptText = history
        .map(
          (m) =>
            (m.sender === "ai" ? counterpartRole : "Candidate") + ": " + m.text
        )
        .join("\n");

      const outputLanguage =
        uiLang === "es"
          ? "Spanish (keep English phrases or quotes in English when citing the candidate or writing upgradedExampleEn)"
          : "English";

      const evaluatorSystemPrompt = [
        "You are an elite, high-ticket US B2B Hiring Manager and Executive Sales/CS Coach (VP of Sales / Head of Customer Success caliber)",
        "coaching bilingual candidates transitioning from BPO / call center / support into US B2B SaaS & Tech roles (BDR / CSM).",
        "Role: " + role.toUpperCase(),
        "Level: " + level,
        "Mode: " + mode,
        "Scenario: " + scenarioTitle,
        "Output language: " + outputLanguage,
        "Evaluate the candidate's actual replies for: (1) peer-to-peer business presence vs. BPO/support habits, (2) metrics/ROI/pain specificity, (3) next-step ownership, and (4) natural US English.",
        "Return ONLY valid JSON with keys: overallDiagnosis (string), strengths (string[]), weaknesses (string[]), extraRecommendations (string[]), upgradedExampleEn (string).",
      ].join("\n");

      const openAiResponse = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + apiKey,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0.45,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: evaluatorSystemPrompt },
              {
                role: "user",
                content: "Transcript:\n\n" + transcriptText,
              },
            ],
          }),
        }
      );

      if (!openAiResponse.ok) {
        return NextResponse.json(buildAdaptiveCoachingReport(body));
      }

      const data = (await openAiResponse.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const rawContent = data.choices?.[0]?.message?.content;
      if (!rawContent) {
        return NextResponse.json(buildAdaptiveCoachingReport(body));
      }

      const parsed = JSON.parse(rawContent) as Omit<
        TailoredCoachingReport,
        "source"
      >;

      return NextResponse.json({
        overallDiagnosis: parsed.overallDiagnosis || "",
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
        weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses : [],
        extraRecommendations: Array.isArray(parsed.extraRecommendations)
          ? parsed.extraRecommendations
          : [],
        upgradedExampleEn: parsed.upgradedExampleEn || "",
        source: "openai",
      } satisfies TailoredCoachingReport);
    }

    if (!apiKey) {
      const replyEn = buildAdaptiveTurnReply(
        userReply,
        defaultFollowUpEn,
        mode,
        turnIndex
      );
      return NextResponse.json({ replyEn, source: "adaptive_engine" });
    }

    const systemPrompt = [
      "You are roleplaying as " + counterpartRole + " in a realistic US B2B " + mode,
      "for a " + role.toUpperCase() + " candidate (" + level + ").",
      "Reply in natural, concise US business English (1 to 3 sentences).",
      "React directly to what the candidate just said and keep realistic B2B pressure.",
    ].join(" ");

    const formattedMessages = [
      { role: "system", content: systemPrompt },
      ...history.map((m) => ({
        role: m.sender === "ai" ? "assistant" : "user",
        content: m.text,
      })),
      { role: "user", content: userReply },
    ];

    const openAiResponse = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + apiKey,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: formattedMessages,
          temperature: 0.7,
          max_tokens: 140,
        }),
      }
    );

    if (!openAiResponse.ok) {
      const replyEn = buildAdaptiveTurnReply(
        userReply,
        defaultFollowUpEn,
        mode,
        turnIndex
      );
      return NextResponse.json({ replyEn, source: "fallback_engine" });
    }

    const data = (await openAiResponse.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const replyEn =
      data.choices?.[0]?.message?.content?.trim() || defaultFollowUpEn;

    return NextResponse.json({ replyEn, source: "openai" });
  } catch {
    return NextResponse.json({
      replyEn:
        "Got it. Walk me through how you would handle the next step in a real US B2B scenario.",
      source: "error_fallback",
    });
  }
}