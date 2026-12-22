/**
 * Vercel Serverless Function: POST /api/coach
 * Analyzes player run telemetry (balance errors, W-sprint ratio, camera hand usage,
 * declined calls, breaths, fall side) and returns a sharp, funny, practical debrief.
 */

async function callAIJson(systemPrompt, userPrompt) {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (geminiKey) {
    const models = ['gemini-2.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'];
    let lastErr = null;
    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const r = await fetch(url, {
        signal: AbortSignal.timeout(9000),
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: {
            temperature: 0.85,
            maxOutputTokens: 800,
            responseMimeType: 'application/json'
          }
        })
      }).catch((err) => {
        lastErr = err;
        return null;
      });
      if (!r) continue;
      if (r.status === 404 || r.status === 429 || r.status >= 500) {
        lastErr = new Error(`Gemini ${model} HTTP ${r.status}`);
        continue;
      }
      if (!r.ok) throw new Error(`Gemini ${model} HTTP ${r.status}`);
      const data = await r.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const txt = parts.filter((p) => !p.thought && p.text).map((p) => p.text).join('') || parts[0]?.text || '';
      try {
        return { provider: 'Gemini', json: JSON.parse(txt) };
      } catch {
        lastErr = new Error('Invalid Gemini response');
      }
    }
    if (lastErr) throw lastErr;
  }

  if (groqKey) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: 0.85,
        max_tokens: 350,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    if (!r.ok) throw new Error(`Groq HTTP ${r.status}`);
    const data = await r.json();
    const txt = data?.choices?.[0]?.message?.content || '';
    return { provider: 'Groq', json: JSON.parse(txt) };
  }

  if (openaiKey) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.85,
        max_tokens: 350,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    if (!r.ok) throw new Error(`OpenAI HTTP ${r.status}`);
    const data = await r.json();
    const txt = data?.choices?.[0]?.message?.content || '';
    return { provider: 'OpenAI', json: JSON.parse(txt) };
  }

  return null;
}

function buildFallbackCoach(t) {
  if (t.outcome === 'win') {
    const msg = t.level === 2
      ? `Clean wire-walk! You juggled Reels, calls, and deadlines with ${t.sprintPct}% W-sprint and declined ${t.declined} distractions.`
      : `Day 1 cleared at ${t.distance}% in ${t.elapsed}s! You kept your head while new Reels kept spawning.`;
    const tip = t.breathsUsed === 0
      ? 'Real-life tip: Even when winning, pause for one deliberate breath (Space) before chaos stacks up.'
      : 'Real-life tip: Notice how easing off W during big gusts beats forcing speed—same rule for deep work!';
    return { message: msg, tip };
  }
  if (t.outcome === 'timeout') {
    return {
      message: `Playing it too safe cost you the 30s clock at ${t.distance}%! Your W-sprint ratio was only ${t.sprintPct}%.`,
      tip: 'Fix: Commit to holding W during calm green gaps, then ease off for half a second when a gust slams.'
    };
  }
  if (t.outcome === 'fall_left') {
    return {
      message: `Classic left-side trap—"${t.killer || 'Reels'}" dragged you off at ${t.distance}%. Overcorrecting late makes the pole snap!`,
      tip: t.declined === 0
        ? 'Fix: Hit E / click / flick your hand outward to decline early instead of ignoring the notification.'
        : 'Fix: Nudge D (or tilt hand right) slightly earlier as soon as the marker leaves green, and use Space to reset.'
    };
  }
  return {
    message: `Burned out right into "${t.killer || 'Deadline'}" at ${t.distance}%! ${t.coffeeUsed > 0 ? 'That coffee jitter crash hit hard.' : 'Too much panic sprint on the right edge.'}`,
    tip: 'Fix: Release W briefly when alarm gusts slam, and take a Space Deep Breath before rushing back.'
  };
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const t = req.body || {};
  const telemetry = {
    level: Number(t.level) || 1,
    problem: String(t.problem || '').slice(0, 120),
    outcome: String(t.outcome || 'fall_left'),
    killer: String(t.killer || '').slice(0, 40),
    distance: Math.round(Number(t.distance) || 0),
    elapsed: Number(Number(t.elapsed || 0).toFixed(1)),
    sprintPct: Math.round(Number(t.sprintPct) || 0),
    declined: Number(t.declined) || 0,
    acceptedCalls: Number(t.acceptedCalls) || 0,
    breathsUsed: Number(t.breathsUsed) || 0,
    coffeeUsed: Number(t.coffeeUsed) || 0,
    overcorrections: Number(t.overcorrections) || 0,
    usedCamera: Boolean(t.usedCamera)
  };

  const systemPrompt = `You are a sharp, funny Hinglish-friendly game coach for a tightrope game about real-life distraction vs deadlines.
Respond in STRICT JSON:
{
  "message": "1-2 punchy sentences reacting specifically to their stats and what made them fall/win (light Hinglish flavor OK, keep clear English).",
  "tip": "1 concrete habit tying a game mechanic (W sprint pacing, E/flick decline, Space deep breath, or early A/D/hand nudge) to real everyday life."
}`;

  const userPrompt = `Analyze this run: ${JSON.stringify(telemetry)}`;

  try {
    const ai = await callAIJson(systemPrompt, userPrompt);
    if (!ai) {
      return res.status(200).json({ source: 'builtin', provider: 'Built-in', ...buildFallbackCoach(telemetry) });
    }
    const j = ai.json || {};
    const fb = buildFallbackCoach(telemetry);
    return res.status(200).json({
      source: 'ai',
      provider: ai.provider,
      message: String(j.message || fb.message).slice(0, 260),
      tip: String(j.tip || fb.tip).slice(0, 200)
    });
  } catch (err) {
    return res.status(200).json({
      source: 'builtin',
      provider: 'Built-in',
      ...buildFallbackCoach(telemetry),
      note: String(err?.message || err)
    });
  }
}
