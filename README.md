<div align="center">

<img src="./media/focus-rope-cover-3x2.png" alt="FOCUS ROPE Banner" width="100%" />

# FOCUS ROPE

**30 seconds. One rope. Every distraction pulling at you.**

An interactive sky-tightrope game turning real everyday struggles—**Reels, incoming calls, deadlines, and burnout**—into a tense 30-second sprint-vs-balance challenge. Play with **keyboard buttons**, **on-screen touch pads**, OR **live webcam Hand & Finger tracking**.

[![Live Demo](https://img.shields.io/badge/PLAY%20LIVE-larper--one.vercel.app-ff4f97?style=for-the-badge&logo=vercel&logoColor=white)](https://larper-one.vercel.app)
[![Built with Vite](https://img.shields.io/badge/Vite-8.4.5-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Hand%20Tracking-00b8d9?style=for-the-badge)](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker)
[![Gemini AI](https://img.shields.io/badge/Gemini-Custom%20Distractions-ffbe4d?style=for-the-badge&logo=google&logoColor=1b112c)](https://ai.google.dev/)

[**Play Live Now →**](https://larper-one.vercel.app) · [**Features**](#-features) · [**Controls**](#-controls) · [**How It Works**](#-how-it-works) · [**Run Locally**](#-run-locally)

</div>

---

## Preview

<div align="center">
  <img src="./media/focus-rope-gameplay-3x2.png" alt="FOCUS ROPE Day 2 Live Gameplay" width="90%" />
  <br />
  <sub><em>Day 2 live gameplay: juggling incoming <code>GF CALLING...</code> traps, scrolling Reels, <code>DEADLINE HAI!</code> alarms, and the 30-second countdown.</em></sub>
</div>

---

## Why FOCUS ROPE?

Every day feels like walking a tightrope with no flat ground. Playing it too slow misses the deadline; rushing blindly tips you into distraction or burnout. **FOCUS ROPE** turns that exact tug-of-war into physics:

- **The rope never stays flat** — organic drift, gravity amplification, and incoming gusts constantly pull you off-center.
- **You can't win by playing safe** — without holding **`W`**, you only reach ~**51.6%** in **30 seconds**.
- **Holding `W` raises the stakes** — sprinting gets you across in time, *while amplifying wobble and distraction pulls*.
- **Calm beats panic** — easing off `W` during heavy gusts, declining calls early, and holding `Space` to take a Deep Breath wins the wire.

---

## Features

| Feature | What It Does |
|---|---|
| **2 Handcrafted 30s Levels** | **Day 1 (`REEL DEKHEGA?`)** spawns vertical Reels non-stop until 100%. **Day 2 (`AA JAO… CALLING!`)** adds ringing call traps (`DECLINE` vs. risky `5 MIN` backlash), sudden alarm jolts, and Coffee mugs (3s steady boost → jitter crash!). |
| **Dual Controls (Buttons + Webcam)** | Play with `A`/`D`/`W` **and/or** live client-side webcam tracking (`@mediapipe/tasks-vision` v1.5.0). Zero video ever leaves your device. |
| **2-Hand Pole & 1-Finger Modes** | Hold up **both hands** like gripping an invisible bamboo pole, or raise **1 index finger** to balance. Quick outward flick declines active calls! |
| **Stereo Hinglish Meme Voices** | Left-side Reels and calls pan to your **left ear**; right-side panic hits your **right ear** using Web Audio `StereoPannerNode` + preloaded `.m4a` clips. |
| **AI Distraction Customizer** | Type *your own* real everyday problem on the start screen and `/api/distractions` turns it into custom Hinglish comic bubbles for Day 1 and Day 2 (with an instant offline fallback). |
| **Cel-Shaded Sunset Renderer** | Full Canvas 2D scene with god rays, layered clouds, distant city lights, perspective braided rope, flexing bamboo pole, speed lines, and a curved SVG `BALANCE` arc. |

---

## Controls

| Action | Keyboard / Mouse | Webcam Hand / Finger | On-Screen Pad |
|---|---|---|---|
| **Balance Left / Right** | `A` / `D` or `←` / `→` | Tilt 2 hands like a pole, or wave 1 finger | `← A` / `D →` |
| **Sprint Fast (beat 30s!)** | Hold `W` or `↑` | Works alongside `W` | `HOLD W RUN` |
| **Deep Breath (steady wobble)** | Hold `Space` or Right-Click | Works alongside `Space` | `SPACE BREATH` |
| **Decline Call / Swat Reel** | `E` or Left-Click card | Quick outward hand flick | `E DECLINE` |
| **Sip Coffee (Day 2)** | `Q` or Left-Click mug | Click `SIP (Q)` | — |
| **Instant Restart** | `R` | — | `↻` |

> **Tip:** Use the `⇄` button on the camera preview to invert tilt direction, or `◎` to recalibrate your neutral pose anytime.

---

## Levels & Custom Voice Clips

| Level | Theme | Timer | Core Challenge |
|---|---|---|---|
| **Day 1** | `REEL DEKHEGA?` | `30.0s` | New Reels spawn non-stop pulling left while you sprint with `W` |
| **Day 2** | `AA JAO… CALLING!` | `30.0s` | Reels + ringing `GF CALLING...` traps + `DEADLINE HAI!` alarm slams + Coffee crash |

All 5 custom meme clips live in [`public/voices/`](./public/voices/) (drop in `.mp3`/`.wav`/`.m4a` anytime—see [`public/voices/README.txt`](./public/voices/README.txt)):

- `reel-dekhega.m4a` — Day 1 start & left Reels (take 1)
- `reel-dekhega-2.m4a` — Alternate left Reels (auto-skips the `2.1s` intro via Web Audio offset)
- `kaka-ko-pyaar.m4a` — Gossip meme reel & bestie call
- `ae-garudo-ud.m4a` — Right-side alarm slam, coffee boost, and fall/timeout
- `aao-na.m4a` — Day 2 start & `GF CALLING...` trap

---

## How It Works

```mermaid
flowchart LR
  A["Keyboard A/D/W + Space/E"] --> C["60fps Tightrope Engine"]
  B["Webcam HandLandmarker (Local WASM)"] --> C
  D["AI /api/distractions (Gemini)"] --> C
  C --> E["Canvas 2D Sunset Renderer + SVG Arc"]
  C --> F["Web Audio Stereo SFX & Voices"]
```

### Core Balance & Speed Math

Every frame updates tilt $\theta \in [-1, 1]$ (left = Reels/Calls, right = Deadline/Burnout):

$$a(t) = F_{\text{drift}}(t) + g\,\theta\,s_W + m_W \sum_i F_i(t) + \tau_{\text{btn}}\,u_{\text{btn}} + \tau_{\text{hand}}\,u_{\text{hand}}$$

With 2-hand webcam tracking, mirrored palm landmarks drive the virtual bamboo pole directly:

$$\phi = \operatorname{atan2}(y_R - y_L,\; x_R - x_L)$$

| Mode | Speed | Time to 100m | Outcome |
|---|---|---|---|
| **Without `W`** (Day 1) | `1.72 m/s` | `58.1s` (`51.6m` at 30s) | Impossible in 30s |
| **With `W` + Balance** (Day 1) | `4.45 m/s` | `~22.5s` | Winnable with rhythm & breaths |
| **Hands-off + `W`** (Day 1) | `4.45 m/s` | Falls at `~4.0s` | Pulled into Reels |

---

## Tech Stack

- **Frontend:** Vanilla JavaScript (ES Modules), HTML5 Canvas 2D, CSS3, SVG
- **Build & Tooling:** Vite `8.4.5`, Node.js
- **Hand & Finger Tracking:** MediaPipe (`@mediapipe/tasks-vision` `1.5.0`, client-side WebAssembly / GPU)
- **Audio:** Web Audio API (`StereoPannerNode`, synthesized SFX, `.m4a` preloading) + Web Speech API fallback
- **AI Backend:** Vercel Serverless Functions (`/api/distractions`) supporting **Gemini** (`gemini-3.5-flash-lite` with fallback), **Groq**, or **OpenAI**
- **Hosting:** Vercel

---

## Project Structure

```text
├── api/
│   └── distractions.js       # Vercel serverless AI distraction pack generator
├── media/
│   ├── focus-rope-cover-3x2.png
│   └── focus-rope-gameplay-3x2.png
├── public/
│   └── voices/               # Custom stereo meme voice clips (.m4a)
├── src/
│   ├── main.js               # Loop, HUD, camera toggle, keyboard/touch input
│   ├── style.css             # Sunset-indie HUD, curved arc & PiP styles
│   └── game/
│       ├── engine.js         # 60fps tightrope physics & distraction director
│       ├── renderer.js       # Cel-shaded sky, clouds, rope, runner & billboards
│       ├── handTracker.js    # Local MediaPipe 2-hand pole & 1-finger tracker
│       ├── audio.js          # Stereo Web Audio SFX + voice preloader
│       ├── levels.js         # Day 1 & Day 2 configs
│       └── aiClient.js       # Safe client wrapper with offline fallback
├── index.html
├── package.json
├── vercel.json
└── vite.config.js
```

---

## Run Locally

```bash
git clone https://github.com/swiftcoder0/larper.git
cd larper
npm install
npm run dev
```

Open `http://localhost:5173/`.

To enable live AI distraction customization locally, copy `.env.example` to `.env` and add **one** server-side key (never committed to Git):

```env
GEMINI_API_KEY=your_key_here
# Optional alternatives: GROQ_API_KEY or OPENAI_API_KEY
```

---

## Deploy on Vercel

1. Import **`swiftcoder0/larper`** in Vercel (Framework preset: **Vite**).
2. Add **`GEMINI_API_KEY`** (or `GROQ_API_KEY` / `OPENAI_API_KEY`) under **Settings → Environment Variables**.
3. Deploy — **live right now at [https://larper-one.vercel.app](https://larper-one.vercel.app)**!

<div align="center">
  <br />
  <sub>Built for players trying to walk the thin line between <em>"ek aur reel"</em> and <em>"deadline hai!"</em></sub>
</div>
