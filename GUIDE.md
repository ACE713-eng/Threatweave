# ThreatWeave guide

Open **Assistant** on any page. Choose a common question or type “How do I trace a log?” and follow **Inspect sample #42** to see two copies of one event. The guide adapts its links to the demo and signed-in workspace.

The local guide runs in the browser. It needs no account, key or running backend. It keeps up to ten exchanges in memory while open. Ask “What next?” to move to the next investigation step. Closing it clears the conversation and Gemini opt-in.

## Optional Gemini matching

1. Create a [Gemini API key](https://ai.google.dev/gemini-api/docs/api-key). Keep it on the server. Never put it in a Vite variable or frontend file.
2. For Docker Compose, set `GEMINI_API_KEY` in the ignored root `.env` file, then run `docker compose up -d api`. For a standalone FastAPI server, set the same variable in the server environment and restart the API. To select another compatible text model, set `GEMINI_MODEL`. The default is `gemini-3.5-flash-lite`.
3. With the frontend connected to that API, open **Assistant** and select **Send typed questions to Gemini**. This option appears when the status endpoint reports a configured key. A successful response shows **Matched by Gemini**.

Only a typed question and a fixed topic list go to the provider. The guide never fetches log records, account details or investigation results. Keep sensitive information out of typed questions. Shortcuts always run locally. The server accepts only a known topic key, and the frontend supplies the text and destination for each key. Unrecognized output, timeouts and API failures fall back to local help.

The optional matching endpoint is public. Each API process allows six requests per client address and 30 total per rolling minute. Configure a provider quota to control usage across workers. The mobile static preview uses the local guide unless a reachable backend is configured.
