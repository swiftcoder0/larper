# REEL ROPE

An infinite-sky tightrope balancing game turning everyday digital distraction (**Reels, GF calls, Deadlines, Burnout**) into a tense **30-second sprint-vs-balance** challenge—playable with **keyboard buttons (`A`/`D`/`W`) AND live webcam Hand/Finger tracking**!

## Features
- **2 Focused Levels (30 seconds each)**
  - **Day 1 — `REEL DEKHEGA?`:** Constant imbalance + new vertical Reels spawn continuously until you hit 100%. Hold `W` to sprint fast enough to finish in 30s—every second you hold `W` amplifies your wobble!
  - **Day 2 — `AA JAO… CALLING!`:** All Day 1 Reels + aggressive ringing `"GF CALLING..."` traps (press `E` / click `DECLINE` / flick your hand outward before they drag you off), sudden `"DEADLINE HAI!"` alarm jolts, and overflowing Coffee mugs (3s steady speed burst followed by jitter crash!).
- **Dual Input (Both Work Together!)**
  - **Keyboard:** `A` / `D` (or `←` / `→`) balance, hold `W` (or `↑`) to sprint, `Space` (or Right-Click) for Deep Breath, `E` to decline/swat, `Q` to sip coffee, `R` to retry.
  - **Webcam Hand / Finger Tracking (`@mediapipe/tasks-vision`):** Runs 100% locally in your browser (zero video uploaded). Supports **2-hand invisible bamboo pole** AND **1-hand / single index finger** tilt + quick outward flick to decline calls!
- **Stereo Meme Voice System (`public/voices/`)**
  - Drop custom `.mp3` clips into `public/voices/` (see `public/voices/README.txt`). Built-in stereo Web Audio SFX + Hinglish Speech fallback work out of the box.
- **AI API Integration (`/api/distractions` & `/api/coach`)**
  - Type any real-life problem on the start screen to customize Day 1 & Day 2 Hinglish distractions.
  - End-of-run AI coach reads your balance, sprint ratio, declines, breaths, and falls to deliver a punchy debrief + practical habit.
  - Works seamlessly with **Gemini**, **Groq**, or **OpenAI** via server-side env vars (with zero key exposure and built-in offline fallback!).

## Run Locally
```bash
npm install
npm run dev
```

## Deploy to Vercel + Enable Live AI
1. Push `D:\larper` to GitHub and import into Vercel (Framework: **Vite**).
2. Add **one** environment variable in Vercel → Settings → Environment Variables:
   - `GEMINI_API_KEY` *(recommended)*, OR
   - `GROQ_API_KEY`, OR
   - `OPENAI_API_KEY`
3. Redeploy. The badge automatically flips from `Built-in` to `AI Live`!
