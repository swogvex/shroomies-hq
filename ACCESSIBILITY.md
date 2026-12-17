# Accessibility

Shroomies HQ aims for **WCAG 2.2 AA** on every page, in English and Spanish, in all three themes.

- Everything works with the keyboard only, with a visible focus outline that is never removed.
- Targets are at least 44 px; the floating remote never hides the focused element.
- Text and interface contrast meets AA in the Original, Light and Dark themes.
- Colour is never the only signal.
- Every playful scene has a plain equivalent: the tracker's waveform has a data table, the shelf is a
  list of links, the room will have a list view with the same rewards.
- **Calm mode** and *reduce motion* remove grain, flashes, spinning and big transitions. Nothing flashes
  more than three times a second.
- Players and embeds load only when you ask for them.

Checked on every pull request: axe on every route in each theme (zero violations allowed) and
Lighthouse accessibility ≥ 95. A pass with a real screen reader (NVDA and VoiceOver) is part of the
launch checklist.

Found a barrier? Open an issue with the *bug report* template and the `accessibility` label, or write to
**git.swogvex@gmail.com**. Accessibility problems are treated as bugs, not as nice-to-haves.
