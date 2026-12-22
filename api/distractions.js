/**
 * Vercel Serverless Function: POST /api/distractions
 * Turns a player's real everyday problem into custom Hinglish distraction packs
 * for Day 1 ("REEL DEKHEGA?") and Day 2 ("AA JAO... CALLING!").
 * Supports GEMINI_API_KEY, GROQ_API_KEY, or OPENAI_API_KEY (never exposed to client).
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
            temperature: 0.9,
            maxOutputTokens: 1200,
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
        temperature: 0.9,
        max_tokens: 700,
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
        temperature: 0.9,
        max_tokens: 700,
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

function cleanArray(arr, fallback, maxLen = 40) {
  if (!Array.isArray(arr) || arr.length === 0) return fallback;
  const out = arr
    .map((s) => String(s || '').trim().slice(0, maxLen))
    .filter(Boolean);
  return out.length >= 2 ? out : fallback;
}

function buildFallback(problem) {
  const short = (problem || '').trim();
  return {
    leftLabel: short ? 'TEMPTATION' : 'REELS',
    rightLabel: short ? 'PRESSURE' : 'DEADLINE',
    day1Reels: short
      ? ['REEL DEKHEGA?', 'BAS 5 MIN!', 'EK AUR SCROLL!', 'ABHI CHHOD NA!']
      : ['REEL DEKHEGA?', 'EK AUR SCROLL!', 'BAS 5 MIN!', 'NO SKIP!'],
    day1Right: ['KAAM KAR BHAI', 'TIME BHAAG RHA!', 'FOCUS!'],
    day2Calls: [
      { caller: 'GF CALLING...', line: 'AA JAO NA!' },
      { caller: 'BESTIE CALLING...', line: 'FREE HO KYA?' },
      { caller: 'SQUAD CALLING...', line: 'CHAL NA YAAR!' }
    ],
    day2Right: ['DEADLINE HAI!', 'SO GAYA TOH GAYA!', 'COFFEE LE LE!'],
    summary: short
      ? `Custom pack tailored for "${short.slice(0, 60)}" (add an API key in Vercel for live AI generation).`
      : 'Classic Hinglish Reel & Call pack ready.'
  };
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const problem = String(req.body?.problem || '').trim().slice(0, 140);
  if (!problem) {
    return res.status(200).json({ source: 'builtin', provider: 'Built-in', pack: buildFallback('') });
  }

  const systemPrompt = `You are a witty Indian indie game writer creating ultra-short Hinglish comic speech bubbles for a 30-second sky tightrope balancing game.
Return STRICT JSON with this exact shape:
{
  "leftLabel": "SHORT 1-WORD CAPS (max 10 chars)",
  "rightLabel": "SHORT 1-WORD CAPS (max 10 chars)",
  "day1Reels": ["4 punchy Hinglish temptation bubbles, 2-4 words each, ALL CAPS"],
  "day1Right": ["3 punchy pressure bubbles, 2-4 words each, ALL CAPS"],
  "day2Calls": [
    {"caller": "WHO CALLING... (max 18 chars)", "line": "SHORT HINGLISH LINE (max 18 chars)"},
    {"caller": "...", "line": "..."},
    {"caller": "...", "line": "..."}
  ],
  "day2Right": ["3 urgent deadline/burnout bubbles, 2-4 words each, ALL CAPS"],
  "summary": "One fun sentence describing this custom pack."
}
Keep everything funny, relatable, safe, PG-13, and super short so it fits in comic bubbles.`;

  const userPrompt = `Player's real-life everyday problem: "${problem}". Turn it into custom Day 1 (temptation loop) and Day 2 (calls + deadline chaos) distractions!`;

  try {
    const ai = await callAIJson(systemPrompt, userPrompt);
    if (!ai) {
      return res.status(200).json({ source: 'builtin', provider: 'Built-in', pack: buildFallback(problem) });
    }
    const j = ai.json || {};
    const fb = buildFallback(problem);
    const pack = {
      leftLabel: String(j.leftLabel || fb.leftLabel).toUpperCase().slice(0, 11),
      rightLabel: String(j.rightLabel || fb.rightLabel).toUpperCase().slice(0, 11),
      day1Reels: cleanArray(j.day1Reels, fb.day1Reels, 26),
      day1Right: cleanArray(j.day1Right, fb.day1Right, 26),
      day2Calls: Array.isArray(j.day2Calls) && j.day2Calls.length >= 2
        ? j.day2Calls.slice(0, 4).map((c, idx) => ({
            caller: String(c?.caller || fb.day2Calls[idx % 3].caller).toUpperCase().slice(0, 20),
            line: String(c?.line || fb.day2Calls[idx % 3].line).toUpperCase().slice(0, 20)
          }))
        : fb.day2Calls,
      day2Right: cleanArray(j.day2Right, fb.day2Right, 26),
      summary: String(j.summary || fb.summary).slice(0, 140)
    };
    return res.status(200).json({ source: 'ai', provider: ai.provider, pack });
  } catch (err) {
    return res.status(200).json({
      source: 'builtin',
      provider: 'Built-in',
      pack: buildFallback(problem),
      note: String(err?.message || err)
    });
  }
}
