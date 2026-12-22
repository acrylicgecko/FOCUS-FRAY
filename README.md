# FOCUS//FRAY — Attention Survival Protocol

A small, playable 2D top-down game for students whose study sessions get broken up by class-group chats, assignment reminders, LMS alerts and unfinished revision tasks. Your real task and the distraction that usually pulls you away become the scenario. The AI generates the mission tasks and incoming signals, then analyses the player's actual choices after the round.

## Run locally

Requirements: Node.js 18 or newer. No npm packages are required.

```bash
cp .env.example .env
# Edit .env and add your provider URL, API key, and model ID.
npm start
```

Open http://localhost:3000.

The game is playable without an API key using a clearly labelled local fallback. For the Larpathon AI criterion, configure a live model and demonstrate the `AI GENERATED` mission label and post-run AI field notes. The backend expects an OpenAI-compatible `POST /chat/completions` endpoint. Choose a currently available model and endpoint from your provider's dashboard; do not assume the example model name is available on every account.

### Environment variables

| Variable | Purpose |
|---|---|
| `AI_BASE_URL` | Provider API base URL, e.g. `https://api.openai.com/v1` |
| `AI_API_KEY` | Secret API key; server-side only |
| `AI_MODEL` | Model identifier supported by the chosen provider |
| `PORT` | Local port (default `3000`) |

Do not commit `.env`. The browser never receives the API key.

## Controls

- **WASD / arrow keys** — move around the station.
- **Hold SPACE** inside a console — work on that task.
- **C** while at a partly completed console — capture context before leaving.
- **1 / 2 / 3** — respond to an active signal: act now / queue / mute. The buttons in the side panel also work.
- **Hold R** in the green safe zone — recover clarity.

Stabilise all three stations before the 90-second shift ends. An uncaptured unfinished task creates a pursuing Echo and loses its progress. Incoming signal-creatures chase the player and have AI-generated priorities: urgent (act), batch (queue), noise (mute). A correct triage restores a little clarity; a poor choice or missed signal costs focus.

## How AI changes the game

1. **Personalised scenario generation (`POST /api/mission`)** — the model receives the player's selected goal and stated distraction and returns three task labels plus five believable interruptions. It assigns each interruption a priority class (`urgent`, `batch`, `noise`) and a short rationale. Those labels drive the game's triage mechanic and scoring.
2. **Behaviour-grounded coaching (`POST /api/debrief`)** — the game sends only run metrics (task completions, context captures, switches, signal decisions, missed signals and remaining focus). The model returns a specific observation and one next action, grounded in those events.
3. **Server-side key handling** — the key is stored in `.env` and used only by `server.js`.
4. **Transparent fallback** — without a configured provider, the game labels the mission `LOCAL RULES`; it does not pretend a deterministic fallback is model output.

## What problem does it represent?

People often lose momentum when they switch between unfinished tasks and respond to every incoming request as though it were urgent. FOCUS//FRAY makes the invisible costs tangible: uncaptured work creates an Echo, incoming requests require triage, and clarity must be deliberately restored. It rewards a simple coping loop: **capture context → prioritise → focus → recover**.

This is an educational game, not a clinical or productivity assessment. The debrief is a reflection on in-game events, not a diagnosis or measurement of a player's real-world attention.

## Architecture

- `public/index.html` — responsive UI, Canvas 2D game loop, controls, HUD and client-side telemetry.
- `server.js` — built-in Node HTTP server, provider proxy, prompt construction, response validation and local debrief fallback.
- `POST /api/mission` — AI scenario creation.
- `POST /api/debrief` — AI run reflection.
- `GET /api/health` — reports whether live AI credentials are configured (never returns the key).

No database, login, analytics SDK, or player profile is used. The app does not persist the player's task or gameplay metrics.

## Submission note

Create the public GitHub repository during the hackathon's permitted build window and push this project with its actual commit history. Keep `.env` private. Add your live deployment URL, repository URL, and actual demo video URL to Devpost. Do not claim a live model was used unless you configured a key and verified the model responses in the demo.
