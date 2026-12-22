import { DEFAULT_CUSTOM_PACK } from './levels.js';

export async function generateCustomDistractions(problem) {
  const clean = (problem || '').trim();
  if (!clean) {
    return { source: 'builtin', provider: 'Built-in', pack: DEFAULT_CUSTOM_PACK };
  }
  try {
    const res = await fetch('/api/distractions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ problem: clean })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data?.pack) return data;
    throw new Error('Malformed response');
  } catch {
    return {
      source: 'builtin',
      provider: 'Built-in',
      pack: {
        ...DEFAULT_CUSTOM_PACK,
        summary: `Using built-in Hinglish pack (set GEMINI_API_KEY in Vercel for live AI).`
      }
    };
  }
}

export async function fetchRunCoach(telemetry) {
  try {
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(telemetry)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data?.message) return data;
    throw new Error('Malformed response');
  } catch {
    if (telemetry.outcome === 'win') {
      return {
        source: 'builtin',
        provider: 'Built-in',
        message: `You cleared Day ${telemetry.level} in ${telemetry.elapsed}s (${telemetry.sprintPct}% W-sprint, ${telemetry.declined} declined)!`,
        tip: 'Real-life habit: Sprint in calm windows, ease off during chaotic notifications, and take 1 deliberate breath.'
      };
    }
    if (telemetry.outcome === 'timeout') {
      return {
        source: 'builtin',
        provider: 'Built-in',
        message: `Time ran out at ${telemetry.distance}%! Only ${telemetry.sprintPct}% W-sprint wasn't fast enough for 30s.`,
        tip: 'Hold W during green center stretches and only lift W when a big pull hits.'
      };
    }
    if (telemetry.outcome === 'fall_left') {
      return {
        source: 'builtin',
        provider: 'Built-in',
        message: `Pulled left by "${telemetry.killer || 'Reels'}" at ${telemetry.distance}%!`,
        tip: 'Decline calls/reels early (E / click / hand flick) and push Right (D or tilt hand) before the edge.'
      };
    }
    return {
      source: 'builtin',
      provider: 'Built-in',
      message: `Tipped right into "${telemetry.killer || 'Deadline'}" at ${telemetry.distance}%!`,
      tip: 'Ease off W during alarm jolts and hold Space to steady your wobble instead of yanking hard.'
    };
  }
}
