# Gravity Playground

**Physics that plays music.** An interactive React sandbox where you draw platforms, drop balls, and every collision becomes a note.

🔗 **Live demo:** https://ai-bonus-khaki.vercel.app/

## Idea

Most music sequencers are grids and timelines. Here, gravity is the composer:

- **Drag** on the canvas to draw a platform. Its length sets the pitch: short platforms sound high, long ones sound low.
- **Tap** to drop a ball.
- Every ball-platform impact plays a note (louder when the ball hits harder), flashes the platform and bursts into particles.
- Pick a scale (Pentatonic, Minor pentatonic, Dorian, Whole tone, Hijaz) and even total chaos sounds harmonious.
- Turn on **rain** to shower balls from the top, **flip gravity**, tweak bounciness and volume, erase or undo platforms.

Works on desktop and mobile (touch). No backend, no audio files.

## Tech

- React 19 + Vite
- [matter-js](https://brm.io/matter-js/) for 2D physics
- Canvas 2D with a custom renderer (glow, motion trails, particles, ripples)
- Web Audio API for real-time synthesis (oscillators, envelope, feedback delay, compressor)

## Run locally

```bash
npm install
npm run dev
```

Production build: `npm run build`.

## Prompt

This is the prompt used to generate the app:

```text
Generate a completely new React application with AI.

The app must be fully functional, interactive, visually appealing, responsive and deployable.

Idea: "Gravity Playground" - a physics-based musical toy. The user draws platforms
on a canvas with mouse or finger; short platforms play high notes, long ones play
low notes. Tapping drops balls. Every ball-platform collision plays a synthesized
note, with volume based on impact speed, plus a glow flash and particle burst.

Requirements:
- React + Vite, matter-js for physics, Canvas 2D for rendering, Web Audio API for
  sound (synthesize notes, no audio files).
- Several musical scales so any chaos sounds good; controls for scale, bounciness
  and volume.
- Extra toys: rain of balls, flip gravity, pause, undo, eraser, clear, +10 balls.
- Dark neon visual style with glowing platforms, ball trails, ripples and particles.
- Fully responsive with touch support; the control panel collapses on small screens.
- Start screen with a short how-to (also needed to unlock browser audio).
- Cap the number of balls for performance and limit ball speed to avoid tunneling.
- Include a README with the idea description and the exact prompt.
```
