# FluentMind: Teacher Fluency (standalone web app)

Think naturally. Speak confidently.

A personal English speaking coach that runs as its own web app (add it to the iPhone home screen), outside claude.ai.

- **Natural voice:** Cloudflare Workers AI (Deepgram Aura, voice "asteria"), on Cloudflare's free daily allowance (about 7 minutes of new speech a day). Each sentence is stored, so repeats are free. When the allowance is used up, the phone's own voice takes over until 00:00 UTC.
- **AI coach (Nada, feedback, lessons):** Workers AI Gemma, no key needed. If a `GEMINI_KEY` secret is added, Google Gemini answers first and Gemma stands in.
- **Microphone:** on iPhone the answer is recorded and written by Workers AI Whisper (Safari's own speech recognition can lock up after sound plays); Chrome and Edge use the browser's speech recognition.
- **Progress:** saved on the server (Cloudflare KV), protected by the owner's private app code.

## Files
- `public/index.html` is the app. It is built from the FluentMind page that ran inside Claude with `python3 tools/port.py <page.html>`.
- `public/shim.js` gives the app the same building blocks it had inside Claude (AI, voice, mic, saving), backed by this server.
- `worker/index.js` is the server: `/api/tts`, `/api/ai`, `/api/data`, `/api/check`.

## Deploy (Cloudflare, free plan)
1. Cloudflare dashboard → Workers & Pages → Create → Import a repository → choose this repository → Deploy.
2. Open the worker → Settings → Variables and Secrets. Add two **Secrets**:
   - `GEMINI_KEY` (optional): a key from Google AI Studio (aistudio.google.com → Get API key).
   - `APP_CODE`: a private code you choose. The app asks for it once on each device.
3. Open the worker's URL, enter the code, and add it to the home screen.

No keys or personal data are stored in this repository.

## Home screen
`src/home.js` holds the app shell: the four sections (Today, Practise, Courses, You), search, and the settings pages. After changing it run `python3 tools/home.py`, which puts it into `public/index.html`. `public/index.html` is the source of truth for everything else: edit it directly.
