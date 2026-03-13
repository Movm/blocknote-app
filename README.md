# BlockNote App

**A production-ready collaborative document editor for mobile.**

Built with [Expo](https://expo.dev) + [BlockNote](https://www.blocknotejs.org/) + [Hocuspocus/Yjs](https://hocuspocus.dev/) for real-time collaboration. Bring your own backend — the app connects to any REST API and Hocuspocus server.

<!-- TODO: Add screenshot or demo GIF here -->
<!-- ![BlockNote App Demo](./assets/demo.gif) -->

## Why

Running a web-based block editor like BlockNote on mobile is hard. WebViews can't open raw WebSocket connections (CORS), React Native can't run DOM-based editors natively, and bridging state between the two worlds is error-prone.

This app solves all three problems with a tested architecture:

- **Expo DOM components** (`'use dom'`) run BlockNote in a managed WebView
- **BridgedWebSocket** proxies WebSocket connections through the native layer, bypassing CORS
- **Zustand bridge store** synchronizes state between native UI and the DOM editor via async props

The result is a native-feeling app with a full-featured web editor inside.

## Features

- Real-time collaborative editing with live cursors and presence avatars
- Document list with search and grid/list toggle
- In-document chat (synced via Yjs — no extra server needed)
- Pluggable document templates
- Light and dark theme
- Export to DOCX/PDF (requires backend conversion endpoints)

## Quick Start

### 1. Start a backend

The app needs a REST API for documents and a Hocuspocus server for real-time sync. At minimum:

```js
// server.js
import { Server } from "@hocuspocus/server";
import express from "express";

const app = express();
app.use(express.json());

let docs = [];

app.get("/api/docs", (req, res) => res.json(docs));
app.post("/api/docs", (req, res) => {
  const doc = { id: crypto.randomUUID(), title: req.body.title, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
  docs.push(doc);
  res.json(doc);
});
app.get("/api/docs/:id", (req, res) => res.json(docs.find(d => d.id === req.params.id)));
app.put("/api/docs/:id", (req, res) => {
  const doc = docs.find(d => d.id === req.params.id);
  if (doc) Object.assign(doc, req.body, { updated_at: new Date().toISOString() });
  res.json(doc);
});
app.delete("/api/docs/:id", (req, res) => {
  docs = docs.filter(d => d.id !== req.params.id);
  res.sendStatus(204);
});

app.listen(3000, () => console.log("API on :3000"));
Server.configure({ port: 3001 }).listen();
```

### 2. Run the app

```bash
git clone https://github.com/moritzWa/blocknote-app.git
cd blocknote-app
npm install
npx expo start
```

### 3. Configure endpoints

Edit `config.ts` or set environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `EXPO_PUBLIC_API_URL` | `http://localhost:3000/api` | REST API base URL |
| `EXPO_PUBLIC_HOCUSPOCUS_URL` | `ws://localhost:3001` | Hocuspocus WebSocket URL |

## Architecture

```
blocknote-app/
├── app/                    Expo Router pages (document list, editor)
├── src/                    Reusable editor library
│   ├── context/            EditorAdapter interface (platform abstraction)
│   ├── components/         BlockNoteEditor, PresenceAvatars
│   ├── hooks/              useCollaboration, useDocumentChat
│   ├── stores/             Document CRUD store
│   └── lib/                Templates, block utilities
├── components/
│   ├── dom/                EditorDOM — BlockNote in 'use dom' + BridgedWebSocket
│   └── native/             TopBar, ChatSidebar, GuestBanner
├── services/               API client, EditorAdapter implementation
├── stores/                 App-level Zustand stores
└── theme/                  Colors, typography, spacing (indigo palette)
```

### EditorAdapter

The editor library is backend-agnostic. All platform concerns are abstracted behind `EditorAdapter`:

```ts
interface EditorAdapter {
  fetch: (url: string, options?: RequestInit) => Promise<Response>;
  getApiBaseUrl(): string;
  getHocuspocusUrl(): string;
  navigateToDocument(documentId: string): void;
  navigateToHome(): void;
  getWebSocketPolyfill?(): unknown;  // BridgedWebSocket for Expo DOM
}
```

**Adding authentication:** wrap the adapter's `fetch` with your own interceptor:

```ts
const authenticatedAdapter: EditorAdapter = {
  ...baseAdapter,
  fetch: async (url, options) => {
    const headers = new Headers(options?.headers);
    headers.set('Authorization', `Bearer ${myToken}`);
    return fetch(url, { ...options, headers });
  },
};
```

## Backend API Contract

### Document CRUD (required)

| Method | Endpoint | Body | Response |
|--------|----------|------|----------|
| `GET` | `/docs` | — | `Document[]` |
| `POST` | `/docs` | `{ title }` | `Document` |
| `GET` | `/docs/:id` | — | `Document` |
| `PUT` | `/docs/:id` | `{ title }` | `Document` |
| `DELETE` | `/docs/:id` | — | `204` |

### Export (optional)

| Method | Endpoint | Body | Response |
|--------|----------|------|----------|
| `GET` | `/docs/:id/export/html` | — | `text/html` |
| `POST` | `/exports/docx` | `{ content, title }` | `application/octet-stream` |
| `POST` | `/exports/pdf` | `{ content, title }` | `application/octet-stream` |

### Document type

```ts
interface Document {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}
```

## Custom Templates

Edit `src/lib/templates.ts` to add your own document templates:

```ts
{
  id: 'proposal',
  name: 'Project Proposal',
  description: 'Template for project proposals',
  icon: '📋',
  defaultTitle: 'New Proposal',
  content: '<h1>Project Proposal</h1><h2>Summary</h2><p></p>...',
}
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile framework | Expo 55, React Native 0.83, React 19 |
| Editor | BlockNote 0.47 (block-based rich text) |
| Collaboration | Yjs (CRDT) + Hocuspocus (WebSocket provider) |
| State | Zustand 5 |
| Editor UI | Mantine v8 (inside DOM component only) |
| Navigation | Expo Router |

## Contributing

1. Fork the repo
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes (`git commit -m 'feat: add my feature'`)
4. Push to the branch (`git push origin feature/my-feature`)
5. Open a Pull Request

## License

MIT — see [LICENSE](./LICENSE)
