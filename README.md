# A Magical Quest for You

A short, romantic, 2D side-scrolling Harry Potter-themed proposal game built with smooth vector HTML5 Canvas rendering, parallax moonlight scenery, dynamic cloth physics, and pure Web Audio API synthesized harp & celesta chimes.

## How to Play
Simply open `index.html` in any modern desktop or mobile browser (no build step or server required!).

- **Desktop:** `Arrow Keys` or `A` / `D` to walk, `Space` / `W` / `Up Arrow` to jump.
- **Mobile:** Use the subtle on-screen touch arrows/jump button (or tap directly on the scene to jump).
- Collect all **10 enchanted blossoms** along the moonlit cobblestone path to unlock the proposal sequence at the stone gazebo.

## Personalizing Your Proposal
Open [`game.js`](game.js) and edit the **`CONFIG`** object right at the top of the file:

- `girlfriendName` — Her name
- `greetingPrefix` — Text before her name on the card (e.g., `"For "`)
- `gameTitle` / `gameSubtitle` / `startButtonText` — Title screen text
- `flowerCount` — Number of magical flowers to gather (default: `10`)
- `leadInMessage` — First line revealed letter-by-letter on the parchment card
- `proposalQuestion` — Your main question (e.g., `"Will you be mine?"` or `"Will you go out with me?"`)
- `yesButtonText` / `noButtonText` — Button labels
- `dodgeMessages` — Playful floating tooltips when the `"No"` button dodges away
- `celebrationTitle` / `celebrationMessage` — Shown after she clicks **"Yes!"** (`{name}` is automatically replaced with `girlfriendName`)
- `replayButtonText` — Replay button text

## Files
- `index.html` — Minimal semantic page shell, Google Fonts, SVG emblems, and overlays
- `styles.css` — Midnight/emerald/gold glassmorphic styling and responsive layout
- `audio.js` — Pure Web Audio API synthesized soundscape & chimes (zero external audio links)
- `game.js` — Editable `CONFIG`, parallax world renderer, character animations, scarf physics, particles, and proposal cinematic
