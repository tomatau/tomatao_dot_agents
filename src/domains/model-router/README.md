# model-router

What the local model gateway offers: which models answer under each route, in
what order, and the config the gateway reads.

- A route asks for capability first, then cost. It never takes a model outside
  its band, however cheap.
- Assembly speaks in models, scores, tiers, and bands. Only the rendering knows
  the gateway's file format.
- `settings/` rejects a declaration that does not hang together; what is left
  here is what only pricing and assembly can find.
- Keys belong in `model-router/env.local`; the declaration only names them.
- It says what a harness can list: the address and the chat routes. Writing
  that into a harness's own config is `adapters/`.
- It runs as a launch agent, as Hindsight does; launchd itself is
  `clients/launchd.ts`.
