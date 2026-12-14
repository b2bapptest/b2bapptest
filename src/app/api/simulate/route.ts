import { NextResponse } from "next/server";

type HistoryMessage = {
  sender: "ai" | "user";
  text: string;
  timestamp?: string;
};

type SimulateRequestBody = {
  action?: "chat" | "evaluate";
  uiLang?: "es" | "en";
  role?: "bdr" | "csm";
  level?: "bpo_to_b2b" | "role_specific";
  mode?: "interview" | "mock_call";
  niche?: "general" | "freight" | "moving" | "beauty" | "saas";
  cvContext?: string;
  turnIndex?: number;
  userReply?: string;
  history?: HistoryMessage[];
  defaultFollowUpEn?: string;
  isWrapUpTurn?: boolean;
  counterpartRole?: string;
  scenarioTitle?: string;
};

type CoachingPayload = {
  overallDiagnosis: string;
  strengths: string[];
  weaknesses: string[];
  extraRecommendations: string[];
  upgradedExampleEn: string;
  source: "openai" | "adaptive_coach";
};

function buildReactiveFallbackReply(params: {
  userReply: string;
  defaultFollowUpEn: string;
  isWrapUpTurn: boolean;
  niche: string;
}): string {
  const cleanReply = params.userReply.trim();
  const shortQuote =
    cleanReply.length > 75 ? `${cleanReply.slice(0, 72).trim()}...` : cleanReply;

  const ack = shortQuote
    ? `Got it—hearing you mention "${shortQuote}" gives me a clear angle.`
    : "Got it—that gives me a clear angle on how you work.";

  const quickComment =
    params.niche === "freight"
      ? "In freight and logistics, speed and reliability decide whether dispatchers stay on the line."
      : params.niche === "moving"
      ? "In moving and home services, trust and quick scheduling drive conversions."
      : params.niche === "beauty"
      ? "In beauty and CPG, consultative rapport and clear follow-through win accounts."
      : params.niche === "saas"
      ? "In B2B SaaS, tying outreach to operational pain and clear next steps moves pipeline."
      : "In US B2B, clarity and peer-level composure matter more than sounding scripted.";

  if (params.isWrapUpTurn) {
    return `${ack} ${quickComment} ${params.defaultFollowUpEn}`;
  }

  return `${ack} ${quickComment} ${params.defaultFollowUpEn}`;
}

function buildLocalEvaluation(params: {
  uiLang: "es" | "en";
  role: string;
  level: string;
  mode: string;
  niche: string;
  cvContext: string;
  history: HistoryMessage[];
}): CoachingPayload {
  const isEs = params.uiLang !== "en";
  const userTurns = params.history.filter((m) => m.sender === "user");
  const fullText = userTurns.map((m) => m.text).join(" ");
  const lower = fullText.toLowerCase();
  const avgWords =
    userTurns.length > 0
      ? Math.round(
          userTurns.reduce((sum, m) => sum + m.text.trim().split(/\s+/).length, 0) /
            userTurns.length
        )
      : 0;

  const hasMetrics = /\d+%|\$\d+|\b\d+\b/.test(fullText);
  const hasNextStep =
    /\b(book|calendar|follow up|next step|15-minute|schedule|action plan|review|check-in)\b/.test(
      lower
    );
  const hasDiscovery =
    /\b(pain|bottleneck|workflow|roi|adoption|churn|pipeline|outbound|discovery|qualif)\b/.test(
      lower
    );
  const hasCv = params.cvContext.trim().length > 15;

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const extraRecommendations: string[] = [];

  if (avgWords >= 10 && avgWords <= 50) {
    strengths.push(
      isEs
        ? `Buen ritmo conversacional (promedio de ${avgWords} palabras por turno): suficiente sustancia sin perder agilidad.`
        : `Solid conversational pacing (~${avgWords} words per turn): enough detail without dragging.`
    );
  } else {
    weaknesses.push(
      isEs
        ? `Tu promedio fue de ${avgWords} palabras por respuesta; busca respuestas concisas de 15 a 35 palabras con estructura clara.`
        : `Your average reply was ${avgWords} words; aim for crisp 15-35 word answers with a clear structure.`
    );
  }

  if (hasDiscovery) {
    strengths.push(
      isEs
        ? "Incluiste lenguaje orientado a negocio/descubrimiento (dolor, flujo, valor o pipeline) en vez de sonar puramente reactivo."
        : "You used business/discovery language (pain, workflow, value, or pipeline) rather than sounding purely reactive."
    );
  } else {
    weaknesses.push(
      isEs
        ? "Faltó conectar más directo tus respuestas con el dolor operativo del prospecto o el resultado de negocio."
        : "Your answers need stronger ties to prospect operational pain or measurable business outcomes."
    );
  }

  if (hasNextStep) {
    strengths.push(
      isEs
        ? "Mostraste orientación a próximos pasos concretos o seguimiento."
        : "You showed clear ownership of next steps or follow-up."
    );
  } else {
    weaknesses.push(
      isEs
        ? "Cerraste poco el siguiente paso concreto (reunión breve, calendario o plan acordado)."
        : "You left the concrete next step (short call, calendar hold, or action plan) underdefined."
    );
  }

  if (hasCv) {
    if (hasMetrics) {
      strengths.push(
        isEs
          ? "Lograste respaldar tu discurso con datos o cifras concretas alineadas a tu trayectoria."
          : "You backed up your answers with concrete numbers aligned to your background."
      );
    } else {
      weaknesses.push(
        isEs
          ? "Tienes contexto en tu CV, pero en la conversación faltaron números o resultados medibles que anclen tu experiencia."
          : "You provided CV context, but your spoken answers lacked concrete metrics to anchor your claims."
      );
    }
  } else {
    extraRecommendations.push(
      isEs
        ? "Pega o sube un extracto de tu CV antes de la próxima sesión para contrastar tus logros reales con tus respuestas."
        : "Paste or upload a CV snippet before your next session so coaching can cross-check your real experience."
    );
  }

  extraRecommendations.push(
    isEs
      ? `Adapta tu apertura y objeciones al nicho ${params.niche.toUpperCase()} mencionando qué fricción resuelve tu rol en los primeros 20 segundos.`
      : `Tailor your hook and pushback handling to the ${params.niche.toUpperCase()} niche by naming the friction you solve within the first 20 seconds.`
  );

  const overallDiagnosis = isEs
    ? `Evaluación de ${params.role.toUpperCase()} (${params.level} · ${params.mode} · nicho ${params.niche}): ${
        hasDiscovery && hasNextStep
          ? "Base sólida y enfoque práctico; el siguiente salto es afinar precisión ejecutiva y pruebas de impacto."
          : "Buen punto de partida; gana fuerza conectando antes el problema del cliente y cerrando con un siguiente paso claro."
      }`
    : `${params.role.toUpperCase()} evaluation (${params.level} · ${params.mode} · ${params.niche} niche): ${
        hasDiscovery && hasNextStep
          ? "Solid practical foundation; your next edge comes from sharper business framing and concrete proof points."
          : "Good starting baseline; sharpen impact by leading with buyer pain and locking a clear next step."
      }`;

  return {
    overallDiagnosis,
    strengths: strengths.slice(0, 3),
    weaknesses: weaknesses.slice(0, 3),
    extraRecommendations: extraRecommendations.slice(0, 3),
    upgradedExampleEn:
      "In my previous role I handled high-volume live interactions under tight metrics; for B2B outreach, I pair calm objection handling with a quick hypothesis around their workflow and ask for a focused 15-minute next step.",
    source: "adaptive_coach",
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as SimulateRequestBody;
    const action = body.action === "evaluate" ? "evaluate" : "chat";
    const uiLang = body.uiLang === "en" ? "en" : "es";
    const role = body.role === "csm" ? "csm" : "bdr";
    const level = body.level === "role_specific" ? "role_specific" : "bpo_to_b2b";
    const mode = body.mode === "mock_call" ? "mock_call" : "interview";
    const niche = body.niche ?? "general";
    const cvContext = (body.cvContext ?? "").trim().slice(0, 3500);
    const history = Array.isArray(body.history) ? body.history : [];
    const userReply = (body.userReply ?? "").trim();
    const defaultFollowUpEn =
      (body.defaultFollowUpEn ?? "").trim() ||
      "How does that approach help you move a prospect or client to a clear next step?";
    const isWrapUpTurn = Boolean(body.isWrapUpTurn);
    const counterpartRole =
      body.counterpartRole ??
      (role === "bdr" ? "Sales Manager · US B2B" : "Director of Customer Success · US B2B");
    const scenarioTitle = body.scenarioTitle ?? `${role.toUpperCase()} ${mode}`;

    const apiKey = process.env.OPENAI_API_KEY;

    if (action === "chat") {
      const fallbackReply = buildReactiveFallbackReply({
        userReply,
        defaultFollowUpEn,
        isWrapUpTurn,
        niche,
      });

      if (!apiKey) {
        return NextResponse.json({ replyEn: fallbackReply });
      }

      const transcriptText = history
        .slice(-8)
        .map((m) => `${m.sender === "user" ? "Candidate/User" : "Counterpart"}: ${m.text}`)
        .join("\n");

      const systemPrompt = [
        `You are ${counterpartRole} in a realistic US B2B ${mode} for a ${role.toUpperCase()} (${level}) in the ${niche} niche.`,
        "Always reply in natural, concise US English (2 to 4 short sentences max, spoken-call style, no bullet points).",
        "MANDATORY RESPONSE STRUCTURE:",
        "1) Briefly acknowledge what the user just said (show you actually heard their point).",
        "2) Add one sharp, realistic business comment or micro-reaction.",
        isWrapUpTurn
          ? "3) Deliver a quick interview wrap-up signaling the questions are done and they can click End & evaluate for detailed feedback. Do NOT ask a new question."
          : `3) Ask one natural follow-up question aligned with this direction: "${defaultFollowUpEn}".`,
        cvContext ? `Candidate CV context (for subtle relevance): ${cvContext}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const userPrompt = [
        `Recent transcript:\n${transcriptText || "(none)"}`,
        `Latest user message: "${userReply}"`,
      ].join("\n\n");

      const completionRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.65,
          max_tokens: 220,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!completionRes.ok) {
        return NextResponse.json({ replyEn: fallbackReply });
      }

      const completionData = (await completionRes.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const aiText = completionData.choices?.[0]?.message?.content?.trim();
      return NextResponse.json({ replyEn: aiText || fallbackReply });
    }

    // action === "evaluate" -> Feedback detallado al final
    const localEval = buildLocalEvaluation({
      uiLang,
      role,
      level,
      mode,
      niche,
      cvContext,
      history,
    });

    if (!apiKey) {
      return NextResponse.json(localEval);
    }

    const fullTranscript = history
      .map((m) => `${m.sender === "user" ? "User" : "Counterpart"}: ${m.text}`)
      .join("\n");

    const evalSystemPrompt = [
      `You are a strict, constructive US B2B hiring & sales/CS executive coach.`,
      `Write all diagnostic text, strengths, weaknesses, and extraRecommendations in ${
        uiLang === "en" ? "English" : "Spanish"
      }, while keeping upgradedExampleEn in natural US English.`,
      `Provide thorough, specific end-of-session coaching for scenario "${scenarioTitle}" (${role.toUpperCase()}, ${level}, ${mode}, niche: ${niche}).`,
      cvContext
        ? "Cross-check the user's spoken answers against their CV: highlight alignment, underused strengths from the CV, or gaps where claims weren't backed up in the conversation."
        : "No CV was provided; note where adding concrete proof/metrics and niche alignment would strengthen their answers.",
      "Return ONLY valid JSON with exact keys: overallDiagnosis (string), strengths (string[] of 2-4 specific items), weaknesses (string[] of 2-4 specific items), extraRecommendations (string[] of 2-4 actionable items), upgradedExampleEn (string).",
    ].join("\n");

    const evalUserPrompt = [
      cvContext ? `CV CONTEXT:\n${cvContext}` : "CV CONTEXT: None provided.",
      `CONVERSATION TRANSCRIPT:\n${fullTranscript}`,
    ].join("\n\n");

    const evalRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.4,
        max_tokens: 750,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: evalSystemPrompt },
          { role: "user", content: evalUserPrompt },
        ],
      }),
    });

    if (!evalRes.ok) {
      return NextResponse.json(localEval);
    }

    const evalData = (await evalRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = evalData.choices?.[0]?.message?.content?.trim();
    if (!rawContent) {
      return NextResponse.json(localEval);
    }

    const parsed = JSON.parse(rawContent) as Partial<CoachingPayload>;
    return NextResponse.json({
      overallDiagnosis: parsed.overallDiagnosis || localEval.overallDiagnosis,
      strengths:
        Array.isArray(parsed.strengths) && parsed.strengths.length > 0
          ? parsed.strengths
          : localEval.strengths,
      weaknesses:
        Array.isArray(parsed.weaknesses) && parsed.weaknesses.length > 0
          ? parsed.weaknesses
          : localEval.weaknesses,
      extraRecommendations:
        Array.isArray(parsed.extraRecommendations) &&
        parsed.extraRecommendations.length > 0
          ? parsed.extraRecommendations
          : localEval.extraRecommendations,
      upgradedExampleEn:
        parsed.upgradedExampleEn || localEval.upgradedExampleEn,
      source: "openai",
    } satisfies CoachingPayload);
  } catch {
    return NextResponse.json(
      {
        overallDiagnosis:
          "No se pudo completar el análisis remoto en este turno, pero tu sesión quedó registrada.",
        strengths: ["Completaste el intercambio y practicaste respuesta en inglés US."],
        weaknesses: ["Reintenta la evaluación al cerrar para obtener desglose completo."],
        extraRecommendations: ["Verifica tu conexión o configuración de API si usas modelo externo."],
        upgradedExampleEn:
          "I focus on understanding the prospect's bottleneck first, keep my tone direct and peer-level, and lock a clear next step.",
        source: "adaptive_coach",
      },
      { status: 200 }
    );
  }
}