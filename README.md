# BlockNote App

A collaborative document editor for mobile, built with [Expo](https://expo.dev), [BlockNote](https://www.blocknotejs.org/), and [Hocuspocus](https://hocuspocus.dev/) (Yjs).

## Features

- Real-time collaborative editing with live cursors
- Document list with search, grid/list views
- Document chat (Yjs-based, no server needed)
- Export to DOCX/PDF
- Light/dark theme
- Template system (pluggable)
- Offline-capable editor

## Architecture

The app uses a **hybrid native + DOM** architecture:

- **Native layer** (React Native): Document list, top bar, chat sidebar, navigation
- **DOM layer** (Expo DOM component): BlockNote editor runs in a managed WebView via `'use dom'`
- **BridgedWebSocket**: Native manages the real WebSocket connection; the DOM component communicates through async props, solving WebView CORS restrictions

```
app/                    Expo Router pages
src/                    Reusable editor library (EditorAdapter pattern)
components/dom/         BlockNote in Expo DOM component
components/native/      React Native UI components
services/               API client, adapter
stores/                 Zustand state management
```

## Quick Start

```bash
git clone https://github.com/moritzWa/blocknote-app.git
cd blocknote-app
npm install
npx expo start
```

## Configuration

Set environment variables or edit `config.ts`:

| Variable | Default | Description |
|----------|---------|-------------|
| `EXPO_PUBLIC_API_URL` | `http://localhost:3000/api` | REST API base URL |
| `EXPO_PUBLIC_HOCUSPOCUS_URL` | `ws://localhost:3000/ws` | Hocuspocus WebSocket URL |

## Backend Requirements

The app expects a backend implementing these endpoints:

### Document CRUD (required)

```
GET    /docs                    -> Document[]
POST   /docs { title }          -> Document
GET    /docs/:id                -> Document
PUT    /docs/:id { title }      -> Document
DELETE /docs/:id                -> void
```

### Export (optional)

```
GET    /docs/:id/export/html    -> text/html
POST   /exports/docx { content, title } -> binary
POST   /exports/pdf  { content, title } -> binary
```

### Collaboration (required)

A [Hocuspocus](https://hocuspocus.dev/) WebSocket server where document name = document ID.

Minimal example:

```js
import { Server } from "@hocuspocus/server";

const server = Server.configure({ port: 3000 });
server.listen();
```

## EditorAdapter

The core editor library (`src/`) is platform-agnostic via the `EditorAdapter` interface:

```ts
interface EditorAdapter {
  fetch: (url: string, options?: RequestInit) => Promise<Response>;
  getApiBaseUrl(): string;
  getHocuspocusUrl(): string;
  navigateToDocument(documentId: string): void;
  navigateToHome(): void;
  getWebSocketPolyfill?(): unknown;
}
```

To add authentication, wrap the `fetch` function with your own interceptor that injects auth headers.

## Custom Templates

Override templates via `src/lib/templates.ts`:

```ts
export const templates: DocumentTemplate[] = [
  {
    id: 'blank',
    name: 'Blank',
    description: 'Empty document',
    icon: '📄',
    defaultTitle: 'New Document',
    content: '',
  },
  // Add your own...
];
```

## Tech Stack

- **Expo 55** / React Native 0.83 / React 19
- **BlockNote** 0.47 — Block-based rich text editor
- **Yjs** — CRDT for real-time collaboration
- **Hocuspocus** — WebSocket provider for Yjs
- **Zustand** — State management
- **Mantine v8** — UI components (editor only, inside DOM component)

## License

MIT
