import { create } from 'zustand';
import type { EditorApiClient } from '../context/EditorContext';

export interface Document {
  id: string;
  title: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  last_edited_by: string;
  last_edited_at: string;
  folder_id: string | null;
  is_deleted: boolean;
  is_public: boolean;
  document_subtype: string;
  content?: string;
  share_mode?: 'private' | 'authenticated' | 'public';
  share_permission?: 'viewer' | 'editor';
  permissions: Record<string, { level: string; granted_at: string }>;
  metadata?: Record<string, unknown>;
  access_type?: 'owner' | 'direct' | 'group' | 'public';
  creator_name?: string;
}

interface DocumentStore {
  documents: Document[];
  isLoading: boolean;
  error: string | null;
  fetchDocuments: (apiClient: EditorApiClient) => Promise<void>;
  createDocument: (
    apiClient: EditorApiClient,
    title?: string,
    folderId?: string | null,
    documentSubtype?: string
  ) => Promise<Document>;
  updateDocument: (
    apiClient: EditorApiClient,
    id: string,
    updates: Partial<Pick<Document, 'title' | 'folder_id'>>
  ) => Promise<void>;
  deleteDocument: (apiClient: EditorApiClient, id: string) => Promise<void>;
  duplicateDocument: (apiClient: EditorApiClient, id: string) => Promise<Document>;
  clearError: () => void;
}

export const useDocumentStore = create<DocumentStore>((set) => ({
  documents: [],
  isLoading: false,
  error: null,

  fetchDocuments: async (apiClient) => {
    set({ isLoading: true, error: null });
    try {
      const data = await apiClient.get<Document[]>('/docs');
      set({ documents: data, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch documents:', error);
      set({
        error: 'Failed to load documents',
        isLoading: false,
      });
    }
  },

  createDocument: async (
    apiClient,
    title = 'New Document',
    folderId = null,
    documentSubtype = 'blank'
  ) => {
    set({ error: null });
    try {
      const newDocument = await apiClient.post<Document>('/docs', {
        title,
        folder_id: folderId,
        document_subtype: documentSubtype,
      });

      set((state) => ({
        documents: [newDocument, ...state.documents],
      }));

      return newDocument;
    } catch (error) {
      console.error('Failed to create document:', error);
      set({ error: 'Failed to create document' });
      throw error;
    }
  },

  updateDocument: async (apiClient, id, updates) => {
    set({ error: null });
    try {
      const updatedDocument = await apiClient.put<Document>(`/docs/${id}`, updates);

      set((state) => ({
        documents: state.documents.map((doc) => (doc.id === id ? updatedDocument : doc)),
      }));
    } catch (error) {
      console.error('Failed to update document:', error);
      set({ error: 'Failed to update document' });
      throw error;
    }
  },

  deleteDocument: async (apiClient, id) => {
    set({ error: null });
    try {
      await apiClient.delete(`/docs/${id}`);

      set((state) => ({
        documents: state.documents.filter((doc) => doc.id !== id),
      }));
    } catch (error) {
      console.error('Failed to delete document:', error);
      set({ error: 'Failed to delete document' });
      throw error;
    }
  },

  duplicateDocument: async (apiClient, id) => {
    set({ error: null });
    try {
      const duplicatedDocument = await apiClient.post<Document>(`/docs/${id}/duplicate`);

      set((state) => ({
        documents: [duplicatedDocument, ...state.documents],
      }));

      return duplicatedDocument;
    } catch (error) {
      console.error('Failed to duplicate document:', error);
      set({ error: 'Failed to duplicate document' });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
