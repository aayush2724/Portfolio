import { createHandler } from "./_nowPlaying.js"

// GET /api/now-playing → { configured, track }. Read-only; the key stays server-side.
export default createHandler()
