# FOCUS//FRAY — Devpost submission copy

> Replace the bracketed items with your real links and the exact provider/model you actually used. Do not claim live AI until you have tested it.

## Project name

FOCUS//FRAY — Attention Survival Protocol

## Elevator pitch

A playable 2D game that turns attention fragmentation into a survival mechanic. Bring your real task and your biggest distraction; AI builds a mission around them, then evaluates the decisions you actually made in-game.

## Inspiration

A familiar student situation: you sit down to revise for an exam, but class-group chats, assignment reminders, LMS alerts and unfinished topics keep pulling you away. The problem is not always the number of tasks — it is the hidden cost of switching, losing context and treating every alert as urgent. We wanted to make that invisible experience physical, playful and understandable.

## What it does

FOCUS//FRAY is a 90-second top-down 2D game. The player moves between three study stations and must stabilise all three before the shift ends. Holding SPACE builds task progress. Pressing C captures unfinished context before moving away; failing to capture it creates an Echo that follows the player and drains clarity. AI-generated signal-creatures chase the player and must be triaged as ACT NOW, QUEUE or MUTE. A green recovery zone restores focus. At the end, an AI debrief uses the run's actual event metrics to suggest one concrete next step.

## How we built it

The game is built with HTML Canvas 2D and vanilla JavaScript, with a small dependency-free Node.js HTTP backend. The backend calls an OpenAI-compatible chat-completions API. The mission endpoint receives the player's stated goal and distraction and asks the model for three actionable task labels and five realistic interruptions, each classified as urgent, batch or noise with a rationale. These classifications directly drive the in-game triage mechanic. The debrief endpoint receives gameplay metrics — captures, switches, completed stations, correct/incorrect signal decisions and missed signals — and generates a behavioural reflection. API keys remain server-side in environment variables. A clearly marked offline fallback keeps the game playable without credentials.

## What makes the AI meaningful?

AI is not just a chat window or an end-of-game summary. It creates the game content from the player's own context, decides the priority labels that determine the correct gameplay responses, and interprets the player's observed in-game decisions to generate a specific next action. The game mechanics and score respond to those model-generated classifications.

## Challenges we ran into

The main design challenge was making a soft, invisible issue feel like a real game rather than a productivity dashboard. We translated lost context into pursuing Echoes, incoming interruptions into timed triage decisions, and recovery into a safe-zone mechanic. We also kept a local fallback so the game remains playable if an API is unavailable, while clearly distinguishing fallback output from live model output.

## What's next

Add more varied station layouts, accessibility options, saved opt-in session history, and a difficulty mode that adapts signal timing based on player choices. A future version could compare different interruption-management strategies across repeated rounds without treating game scores as a clinical measure.

## Built with

HTML Canvas 2D, JavaScript, Node.js built-in HTTP server, [ACTUAL MODEL PROVIDER], [ACTUAL MODEL NAME].

## Links

- Live demo: [ADD DEPLOYED URL]
- GitHub: [ADD PUBLIC REPOSITORY URL]
- Demo video: [ADD 60–90 SECOND VIDEO URL]
