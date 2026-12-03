# Scrolltide Components

**A free Claude skill for components that answer when you touch them.**

Ask an AI for a button or a carousel and you usually get a CSS transition: it lags behind the
pointer, sticks in a hover state on phones, can't be used from a keyboard, and goes blank when the
GPU resets. This skill builds components the way Scrolltide's shelf of 130+ does, **one interaction,
done physically** (springs, inertia, light that follows the pointer), and then checks every state a
visitor can put it in.

![Five worked components from the skill: a tilt card, a liquid WebGL button, a snapping rail, a dust field and rising text](docs/demo.png)
<sub>The five worked components that ship with the skill, running from the skill's own code. The button is mid-hover.</sub>

## What Claude does with it

1. **Names the interaction** in one sentence, and the states it needs: rest, hover, press, focus.
2. **Picks the lightest technique** that can draw it: DOM and CSS, canvas 2D, one WebGL2 shader,
   and three.js only for real geometry.
3. **Builds it drop-in:** one class prefix, nothing global, fills its parent, a real `<button>`
   under any canvas, springs instead of transitions, a loop that sleeps.
4. **Checks every state with a script**: rest, hover, press, drag, keyboard focus, a phone tap,
   reduced motion and a simulated WebGL context loss. Then it fixes what it finds.
5. **Hands over** the component, a demo, and the notes a host page needs.

## What's inside

- **A house style** (`house-style.md`), **measured from 134 published Scrolltide components**: the
  house spring (stiffness 170, damping 20), the curves and durations the shelf uses, shapes, type,
  and the accessibility floor every component must clear.
- **Tested patterns** (`patterns/`): a frame loop that sleeps and clamps `dt`, springs, pointer and
  touch, raw WebGL2 with context-loss recovery, canvas 2D, drag-fling-snap, accessible split text,
  the drop-in contract and a keyboard and screen-reader table. Every code block compiles under strict
  TypeScript and runs in a browser in the skill's own test.
- **Five worked components** built from those patterns: a tilt card, a liquid WebGL button, a dust
  field, a snapping rail and a rising headline.
- **`componentcheck`** (`scripts/componentcheck.mjs`), a Node + Playwright script that
  photographs each component in every state and fails on what a host page would trip over: errors,
  focus you can't see, a WebGL canvas that stays blank after a context loss, a component wider
  than a phone. It also notes global selectors, loops that run off screen, touch targets under
  24px and motion under reduced-motion.

## Install

**Claude Code**

```
/plugin marketplace add scrolltide/components-skill
/plugin install components@scrolltide
```

Added another Scrolltide skill already? Skip the first line: every Scrolltide skill shares one marketplace.

**Claude Code, by hand.** Copy `skills/scrolltide-components` into `~/.claude/skills/`.

**Claude.ai and the desktop app.** Download
[scrolltide-components.zip](https://github.com/scrolltide/components-skill/releases/latest/download/scrolltide-components.zip),
then Customize → Skills → Upload a skill. Code execution needs to be on.

**For the checks**, once per project:

```
npm i -D playwright && npx playwright install chromium
```

## Try it

- *"A pricing card that tilts toward the cursor and lifts on hover, with a press state on phones."*
- *"A carousel of case studies I can flick through, with keyboard support."*
- *"A primary button whose fill melts toward the cursor."*
- *"Make my existing toggle feel better."*

## Other free Scrolltide skills

| Skill | For |
|---|---|
| [AI Studio](https://github.com/scrolltide/ai-studio-skill) | Whole scroll-driven websites, from the source of real Scrolltide builds |
| [Shaders](https://github.com/scrolltide/shaders-skill) | Animated WebGL backgrounds as single-file React components |
| [Sections](https://github.com/scrolltide/sections-skill) | Drop-in footers, contact, pricing and feature sections |
| [UI](https://github.com/scrolltide/ui-skill) | Dashboards and app screens with data that adds up |

## More components

The patterns here are free. The [Scrolltide library](https://www.scrolltide.co/components?utm_source=github&utm_medium=readme&utm_campaign=components&utm_content=more)
has 130+ finished components written the same way, each the complete source of a shipped piece.
On the Yearly and Lifetime plans, the [Scrolltide MCP](https://www.scrolltide.co/mcp?utm_source=github&utm_medium=readme&utm_campaign=components&utm_content=more)
lets Claude search them and pull one straight into your project; this skill uses it when it's connected.

## Maintaining

```
npm install
npm test        # rebuilds every pattern from the docs, type-checks, bundles, and runs componentcheck on it
npm run pack    # checks the repo, then writes dist/scrolltide-components.zip
```

## Licence

MIT. See [LICENSE](LICENSE).
