# AgriFlow / AgriBee Backend

FastAPI + PostgreSQL API for greenhouses, measurements, rule-based recommendations, and the AI Assistant.

## Database

- Default database name: `agriflow_db` (see `DATABASE_URL` in `.env`).
- Migrations: `alembic upgrade head` from this directory (virtualenv active).

## AI Assistant (Aşama 13-B)

**Providers**

| `ASSISTANT_PROVIDER` | Behavior |
|----------------------|----------|
| `mock` (default) | Development mock; responses are explicitly labeled as non-LLM. |
| `gemini` | **Google Gemini Flash** via official `google-genai` SDK; requires `GEMINI_API_KEY` in `backend/.env` only (never in web/mobile). |

Additional settings: `GEMINI_MODEL` (default `gemini-3.8-flash`), `ASSISTANT_TIMEOUT_SECONDS`, `ASSISTANT_RATE_LIMIT_PER_MINUTE`.

### Endpoints (JWT required)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/v1/greenhouses/{greenhouse_id}/assistant/conversations` | Create conversation (optional `title`) |
| `GET` | `/api/v1/greenhouses/{greenhouse_id}/assistant/conversations` | List conversations for owned greenhouse |
| `GET` | `/api/v1/assistant/conversations/{conversation_id}/messages` | Message history |
| `POST` | `/api/v1/assistant/conversations/{conversation_id}/messages` | Send user message; server builds greenhouse context |

Clients must **not** send system prompts or raw context JSON. Context is built on the server from owned greenhouse data.

### Configuration

See `.env.example` for `ASSISTANT_PROVIDER`, `ASSISTANT_RATE_LIMIT_PER_MINUTE`, `GEMINI_API_KEY`, `GEMINI_MODEL`. Never commit real API keys or expose them to web/mobile clients.

## Tests

```bash
.venv\Scripts\activate
pytest
```

Assistant tests use the mock provider only (no external API calls).