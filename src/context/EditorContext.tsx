'use client';

import { createContext, useContext, type ReactNode } from 'react';

/**
 * Platform-agnostic interface for editor API communication.
 *
 * Each consumer (Vite web, Tauri desktop, Capacitor mobile)
 * provides its own adapter implementation.
 */
export interface EditorAdapter {
  /** Perform a fetch request with appropriate auth (cookies, bearer, etc.) */
  fetch: (url: string, options?: RequestInit) => Promise<Response>;
  /** Base URL for the API (e.g. 'https://api.example.com' or '') */
  getApiBaseUrl(): string;
  /** Hocuspocus WebSocket URL (e.g. 'wss://hocuspocus.example.com') */
  getHocuspocusUrl(): string;
  /** Navigate to a document (platform-specific routing) */
  navigateToDocument(documentId: string): void;
  /** Navigate to document list */
  navigateToHome(): void;
  /** Optional custom WebSocket constructor for environments where native WS doesn't work (e.g. Expo DOM) */
  getWebSocketPolyfill?(): unknown;
}

/**
 * Typed API client derived from an EditorAdapter.
 * Used by Zustand stores which can't call React hooks.
 */
export interface EditorApiClient {
  get<T>(url: string): Promise<T>;
  post<T>(url: string, data?: unknown): Promise<T>;
  put<T>(url: string, data?: unknown): Promise<T>;
  delete<T>(url: string): Promise<T>;
}

/**
 * Create an EditorApiClient from an EditorAdapter.
 */
export function createEditorApiClient(adapter: EditorAdapter): EditorApiClient {
  async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = endpoint.startsWith('http') ? endpoint : `${adapter.getApiBaseUrl()}${endpoint}`;

    const response = await adapter.fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (response.status === 401) {
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      let errorData;
      try {
        errorData = await response.json();
      } catch {
        errorData = { message: response.statusText };
      }
      throw new Error(errorData.message || errorData.error || 'Request failed');
    }

    const contentType = response.headers.get('content-type');
    if (contentType?.includes('application/json')) {
      return await response.json();
    }

    return response as unknown as T;
  }

  return {
    get: <T,>(endpoint: string) => request<T>(endpoint, { method: 'GET' }),
    post: <T,>(endpoint: string, data?: unknown) =>
      request<T>(endpoint, {
        method: 'POST',
        body: data ? JSON.stringify(data) : undefined,
      }),
    put: <T,>(endpoint: string, data?: unknown) =>
      request<T>(endpoint, {
        method: 'PUT',
        body: data ? JSON.stringify(data) : undefined,
      }),
    delete: <T,>(endpoint: string) => request<T>(endpoint, { method: 'DELETE' }),
  };
}

const EditorAdapterContext = createContext<EditorAdapter | null>(null);

export function EditorProvider({ adapter, children }: { adapter: EditorAdapter; children: ReactNode }) {
  return <EditorAdapterContext.Provider value={adapter}>{children}</EditorAdapterContext.Provider>;
}

export function useEditorAdapter(): EditorAdapter {
  const adapter = useContext(EditorAdapterContext);
  if (!adapter) {
    throw new Error('useEditorAdapter must be used within an EditorProvider');
  }
  return adapter;
}
