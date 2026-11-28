# Document Assistant frontend

A React + TypeScript + Vite frontend for the existing Spring Boot / Spring AI RAG backend.

## Run locally

Requirements: Node.js 20+ and npm. Start the Spring Boot backend on `http://localhost:8080` first.

```bash
npm install
```

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Then start the frontend:

```bash
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

The default `VITE_API_BASE_URL=/api` uses the Vite development proxy to forward API requests to `http://localhost:8080`. Change `VITE_DEV_PROXY_TARGET` if your backend uses a different address.

## Build

```bash
npm run build
```

## Backend API contract

- `POST /api/documents/upload` — multipart form field `file`.
- `POST /api/documents/ask` — JSON body `{ "question": "..." }`.

## Existing backend limitations

This frontend uses the endpoints currently available in the backend:

- Removing a ready file from the screen does not delete its PGVector records. Those records remain stored and count toward the backend's three-PDF limit.
- The current `/ask` endpoint searches all indexed PDFs; it does not accept a document-specific filter.
- Source metadata currently includes the filename and page. Passage previews appear if the backend later returns `excerpt`, `content`, or `text`.
- Upload progress reflects browser file transfer. The backend performs embedding and indexing within the upload request, so the UI displays an indexing state while it waits for the response.
