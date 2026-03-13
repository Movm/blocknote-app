import type { EditorAdapter } from '../src/context/EditorContext';
import type { Router } from 'expo-router';
import { API_BASE_URL, HOCUSPOCUS_URL } from '../config';

let _router: Router | null = null;

export function setAdapterRouter(router: Router): void {
  _router = router;
}

export const editorAdapter: EditorAdapter = {
  fetch: async (url, options) => {
    return fetch(url, options);
  },
  getApiBaseUrl: () => API_BASE_URL,
  getHocuspocusUrl: () => HOCUSPOCUS_URL,
  navigateToDocument: (id) => {
    _router?.push({ pathname: '/document/[id]', params: { id } });
  },
  navigateToHome: () => {
    _router?.push('/');
  },
};
