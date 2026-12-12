# Vishesh Saini’s portfolio

## Run locally

Double-click `Start Portfolio.cmd`, or run `node server.mjs` from this folder. Open the local address printed in the terminal. The server uses Node.js and its built-in modules. Press Ctrl+C in the terminal to stop it.

## Files

- `website/` contains the Home, Projects, About and Contact pages. The root also holds a copy of the same pages, so opening `index.html` straight from the folder works too — keep both in sync when editing.
- `website/assets/css/` holds the layers in load order:
  - `styles.css` — base reset, colour tokens and older components.
  - `portfolio.css` — project artwork, the project deck, forms.
  - `motion.css` — the current look and motion system: hero, sticky project cards, scroll marquee, section heads, sub-pages, responsive rules and `prefers-reduced-motion` handling.
- `website/assets/js/`
  - `motion.js` — one passive, rAF-throttled motion engine: entrance choreography, viewport reveals with stagger, sticky card scaling, scroll-linked marquee, count-ups, the scroll progress rail and the hero’s EEG trace canvas.
  - `project-deck.js` — the draggable/swipeable project deck.
  - `project-filters.js` — project categories on the Projects page.
  - `contact.js` — builds the mail draft from the inquiry form.
- `website/assets/fonts/` — self-hosted Inter (variable) and Instrument Serif italic, so the design works offline and never shifts when fonts load.
- `website/assets/documents/` — the downloadable résumé.
- `screenshots/` — reference captures of the current design (before/after, desktop and mobile).

The server reads files directly from `website/`. Refresh the browser after editing. The contact form opens a draft in the visitor’s email app.

## Motion notes

Scroll effects are progressive: the page is fully readable with JavaScript off or with “reduce motion” enabled, and every reveal lands at its final state. The hero canvas stops drawing when it scrolls out of view or the tab is hidden.
