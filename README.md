# Vishesh Saini’s portfolio

## Run locally

Double-click `Start Portfolio.cmd`, or run `node server.mjs` from this folder. Open the local address printed in the terminal. The server uses Node.js and its built-in modules. Press Ctrl+C in the terminal to stop it.

## Files

- `website/` contains the Home, Projects, About and Contact pages.
- `website/assets/css/` contains the shared layout, page styling, artwork and CSS animations.
- `website/assets/js/` contains the project deck, project filters and email form. Each interactive page loads its own script. The deck uses the browser’s Web Animations API for card transitions and schedules drag updates with `requestAnimationFrame`.
- `website/assets/documents/` contains the downloadable résumé.

The server reads files directly from `website/`. Refresh the browser after editing. The contact form opens a draft in the visitor’s email app.
