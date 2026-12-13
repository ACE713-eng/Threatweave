# ThreatWeave

ThreatWeave helps analysts trace security alerts to the records behind them. Use it to distinguish forwarded copies from independent observations, compare source quality and choose a follow-up check.

## Try the demo

Run these commands from the repository root with Node.js and npm installed.

```sh
cd frontend
npm install
npm run dev
```

Open [Home](http://localhost:3000/) or [Documentation](http://localhost:3000/docs). The public walkthrough uses fictional data and works without a database, account or Gemini key.

1. Open [sample alert #42](http://localhost:3000/#sample-42). Expand **Identity**. Collectors A and B recorded the same login as logs #301 and #302.
2. Expand **Source dependence**. Simulate the loss of the identity feed and check what remains.
3. Run a sample check and rate its usefulness. Closing the alert discards the example rating.

## Find a screen

| Path | What you can do |
| --- | --- |
| `/#features` | Compare five ways to examine an alert. |
| `/#demo` and `/#alerts` | Explore charts, filter sample alerts and open evidence on Home. |
| `/demo/dashboard` and `/demo/alerts` | Use the same examples in a separate workspace layout. |
| `/#signin` or `/login` | Sign in with an existing workspace account. |
| `/dashboard` and `/alerts` | Review stored data, run checks and resolve alerts after signing in. |
| `/docs` | Search the user guide for instructions and definitions. |

## Connect a workspace

The frontend uses React, Vite, TypeScript, Zustand and Axios. FastAPI validates requests with Pydantic and stores records through SQLAlchemy. The development Compose configuration provides PostgreSQL and additional services.

- Start the API from the repository root with `docker compose up -d api`. The frontend defaults to `http://localhost:8000/api/v1`. Set `VITE_API_URL` in `frontend/.env.local` before starting Vite if the address differs.
- Check [API health](http://localhost:8000/health). Open the [FastAPI reference](http://localhost:8000/docs) and use `POST /api/v1/auth/register` to create a test user with a username, email, full name and password.
- Sign in on Home. An empty installation needs records before charts and investigations show activity. The sample data stays in the browser.
- Set up [optional Gemini topic matching](GUIDE.md) only on the server. The assistant can explain features and offer destinations. It cannot read the contents of an investigation.

## How evidence works

| Feature | What to look for | Implementation |
| --- | --- | --- |
| Evidence origins | A shared source and event ID group copies. Records with no declared event ID stay separate. | [Grouping](backend/app/services/evidence.py) |
| Source quality | Review duplicates, conflicting observations and timestamp issues in samples of up to 100 records. | [Reliability](backend/app/services/reliability.py) |
| Source dependence | Preview changes in the review queue when one feed is excluded. | [Source comparison](backend/app/services/source_dependence.py) |
| Suggested checks | Find a lookup that can cover several open alerts. | [Recommendations](backend/app/services/evidence_checks.py) |
| Analyst feedback | Rank checks using earlier ratings for the same alert type, source quality, severity and review effort. | [Adaptive ranking](backend/app/services/adaptive_checks.py) |

A log includes a source IP, event type, resource, action and result. Optional origin metadata identifies its source, event ID and collector. An alert links to a primary log and can also reference supporting log IDs. See the [request schemas](backend/app/schemas/__init__.py) and [evidence routes](backend/app/api/v1/evidence.py).

**Interpretation matters.** Success rate counts log results marked `success`. It does not measure detection accuracy. The demo numbers illustrate the workflow and should never be reported as research measurements.

## Verify changes

- In `frontend`, run `npm run type-check` and `npm run build`. The output goes to `frontend/dist`. Configure the web host to serve `index.html` for direct visits to client routes.
- In a Python 3.11 virtual environment, run `python -m pip install -r requirements.txt` and `python -m pytest tests -q` from `backend`. The tests use isolated SQLite fixtures.
- Check [development commands](COMMANDS.md), [deployment notes](DEPLOYMENT.md) and [photo credits](frontend/PHOTOGRAPHY.md).

## License

MIT. Photographs are covered by their respective licenses.
