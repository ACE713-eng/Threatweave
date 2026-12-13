# ThreatWeave guide

Open **Assistant** on any page. Choose a common question or type “How do I trace a log?” and follow **Inspect sample #42** to see two copies of one event. The guide adapts its links to the demo and signed-in workspace.

The local guide runs in the browser. It needs no account, key or running backend. It keeps up to ten exchanges in memory while open. Ask “What next?” to move to the next investigation step. Closing it clears the conversation and Gemini opt-in.

## Start the local API on Windows

Use the following steps from the repository root with Python 3.12. Skip installation if you already have the local environment.

```powershell
python -m venv backend\.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-local.txt
```

Start the API in a separate terminal with port 8000 available.

```powershell
.\backend\.venv\Scripts\python.exe backend\start_local.py
```

Keep the terminal open. Verify [API health](http://127.0.0.1:8000/health). For a fresh database, open [API docs](http://127.0.0.1:8000/docs), expand **POST /api/v1/auth/register**, choose **Try it out**, enter your own details and execute once. Use that username and password to [sign in](http://localhost:3000/#signin). The public demo uses fixed samples, separate from your account.

### Which database is in use?

- An explicit `DATABASE_URL` takes priority. To use an existing PostgreSQL server, supply a SQLAlchemy PostgreSQL URL for a dedicated development database in the backend environment and set a private `JWT_SECRET_KEY`. The database user needs permission to create tables. Start that server separately.
- On a machine provisioned with the ThreatWeave Windows cluster under `%LOCALAPPDATA%\ThreatWeave\Postgres16`, the launcher starts PostgreSQL if needed. It connects to `threatweave_dev` on loopback port 5432 as `threatweave_app`. Keep the password files and JWT secret in the protected `private` folder outside Git. If a file is missing, restore it from a protected backup or reset the corresponding credentials.
- Without either configuration the launcher uses `%LOCALAPPDATA%\ThreatWeave\preview.db` (SQLite) and generates a session secret unless one is set. Switching databases does not migrate previous records. Installing Python dependencies alone does not install a PostgreSQL server.

To inspect tables on the provisioned PC, use a separate PowerShell terminal.

```powershell
$pg = "$env:LOCALAPPDATA\ThreatWeave\Postgres16"
$env:PGPASSFILE = "$pg\private\app.pgpass"
& "$pg\pgsql\bin\psql.exe" -w -h 127.0.0.1 -U threatweave_app -d threatweave_dev -c '\dt'
```

Ctrl+C stops the API. The database stays running. After closing clients, you can stop it with `& "$pg\pgsql\bin\pg_ctl.exe" -D "$pg\data" stop -m smart` in that separate terminal.

### Optional Gemini on Windows

Create a key in [Google AI Studio](https://aistudio.google.com/apikey). Stop the API and restart it with the optional flag.

```powershell
.\backend\.venv\Scripts\python.exe backend\start_local.py --gemini
```

Paste your key at the hidden prompt and press Enter. If the environment already supplies `GEMINI_API_KEY`, the launcher skips the prompt. Keep this terminal open. Stop it with Ctrl+C. The launcher keeps a prompted key in process memory and asks again on the next run.

Open [the desktop site](http://localhost:3000/) and reopen **Assistant**. Select **Send typed questions to Gemini**, type “How do I trace a log?” and look for **Matched by Gemini**. Quick questions always use local answers. The [status endpoint](http://localhost:8000/api/v1/guide/status) reports whether a key is present. Only a successful match confirms that the provider accepted it.

The launcher binds to this computer only. The phone preview continues using local answers. A full deployment uses the main backend dependencies and an explicitly configured database.

## Optional Gemini matching for a deployed API

1. Create a [Gemini API key](https://ai.google.dev/gemini-api/docs/api-key). Keep it on the server. Never put it in a Vite variable or frontend file.
2. For Docker Compose, set `GEMINI_API_KEY` in the ignored root `.env` file, then run `docker compose up -d api`. For a standalone FastAPI server, set the same variable in the server environment and restart the API. To select another compatible text model, set `GEMINI_MODEL`. The default is `gemini-3.5-flash-lite`.
3. With the frontend connected to that API, open **Assistant** and select **Send typed questions to Gemini**. This option appears when the status endpoint reports a configured key. A successful response shows **Matched by Gemini**.

Only a typed question and a fixed topic list go to the provider. The guide never fetches log records, account details or investigation results. Keep sensitive information out of typed questions. Shortcuts always run locally. The server accepts only a known topic key, and the frontend supplies the text and destination for each key. Unrecognized output, timeouts and API failures fall back to local help.

The optional matching endpoint is public. Each API process allows six requests per client address and 30 total per rolling minute. Configure a provider quota to control usage across workers. The mobile static preview uses the local guide unless a reachable backend is configured.