// One export cap shared by the Studio exporter and the dev-server encoder (vite.config.ts).
// Interactive reels run 90–135 s (measured play.malo parts), so 60 s was too short.
export const MAX_REEL_SECONDS = 180
export const MAX_REEL_FRAMES = MAX_REEL_SECONDS * 30
