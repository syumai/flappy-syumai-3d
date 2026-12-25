# Flappy syumai 3D

- [Play Flappy syumai 3D](https://flappy3d.syum.ai/) in a browser with WebGL 2. Guide a flying dumpling through rings above the clouds.
- [@tanakaworld](https://github.com/tanakaworld) designed the syumai avatar. See [3d.syum.ai](https://3d.syum.ai/) for a 3D view of syumai.

## How to play

- Tap, click, or press **Space** or **↑** to start and jump. Press **Esc** to pause or resume. You can also use the pause button and select **Resume**.
- Match the height of the nearest ring. Each ring you fly through earns one point. Missing a ring or flying too high or too low ends the game.
- Stars appear every 10 points and fireworks every 100. With reduced motion enabled, the background stays still and the score changes color instead.
- After a game, select **Play again** to retry or share your score on X.
- Your browser saves your personal best and sound settings across sessions.

## Languages

- Select **English** or **日本語** in the top-right corner to change languages without interrupting a game. The browser saves your choice in `localStorage` under `flappy-syumai-3d-language`.
- Select **Auto** to clear the saved choice and use your browser’s preferred language. This is the default. If neither English nor Japanese is listed, the game uses English.
- Controls, in-game prompts, and score sharing use the selected language. Social preview cards always use Japanese.

## Development

- Use Node.js 24.22 or later in the 24.x series and npm. See [package.json](package.json) for all supported versions.
- Run `npm ci` to install the project’s pinned version of Vite+ and its dependencies. No global CLI is required.
- Run `npm run dev` (`vp dev`) to start the Vite development server.
- Run `npm run build` (`vp build`) to build the static site in `dist/`.
- Run `npm start` or `npm run preview` (`vp preview`) to preview the production build locally.

## Checks

- `npm run check` runs Vite+ formatting, lint, and type checks.
- `npm run fmt` formats the project. Use `npm run lint` or `npm run typecheck` for individual checks.
- `npm test` builds the site and runs the Vitest suite with `vp test run`. It checks flight physics, scoring, scenery, language selection, sharing, and the built site.
- `npm run deploy:check` runs the checks and tests, then performs a Cloudflare deployment dry run without uploading files.

## Deploy to Cloudflare Workers

- [cloudflare.config.ts](cloudflare.config.ts) maps the `flappy-syumai-3d` Worker to [flappy3d.syum.ai](https://flappy3d.syum.ai/). The `workers.dev` subdomain is disabled.
- If you fork this project, update the Worker name, domain, and absolute URLs in `index.html` and `src/share.ts` before deploying.
- Sign in with `npx cf auth login` using the account that manages the domain.
- Run `npm run deploy:check`, then `npm run deploy` to build and publish `dist/` as Cloudflare Workers Static Assets. No database or application secrets are required.

## Project structure

- [src/locale.ts](src/locale.ts) selects the first supported language from `navigator.languages` and saves manual overrides.
- [src/messages.ts](src/messages.ts) contains the English and Japanese text.
- [src/main.ts](src/main.ts) handles controls, screen transitions, sound effects, and the fixed-step game loop.
- [src/flight.ts](src/flight.ts) handles flight physics, ring placement, and collision detection.
- [src/mesh.ts](src/mesh.ts) and [src/world.ts](src/world.ts) build the geometry and render the scene with WebGL 2.
- [src/syumai.ts](src/syumai.ts) generates the dumpling mesh, including the wrapper folds and recessed facial features. The favicon and home screen icon show the model from the front.
- [index.html](index.html) defines the social preview and loads [src/main.ts](src/main.ts).

## License

- [MIT License](LICENSE) © 2026 syumai
