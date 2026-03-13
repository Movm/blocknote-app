// Context & Adapter
export {
  EditorProvider,
  useEditorAdapter,
  createEditorApiClient,
  type EditorAdapter,
  type EditorApiClient,
} from './context/EditorContext';

// Components
export { BlockNoteEditor, type BlockNoteEditorProps } from './components/BlockNoteEditor';
export { PresenceAvatars } from './components/PresenceAvatars';

// Hooks
export {
  useCollaboration,
  useCollaborators,
  type CollaborationUser,
} from './hooks/useCollaboration';
export { useDocumentChat, type ChatMessage } from './hooks/useDocumentChat';

// Stores
export { useDocumentStore, type Document } from './stores/documentStore';

// Lib
export {
  templates,
  getTemplateContent,
  type TemplateType,
  type DocumentTemplate,
} from './lib/templates';
export {
  cn,
  isMac,
  blocksToHTML,
  blocksToMarkdown,
  blocksToPlainText,
  htmlToBlocks,
  markdownToBlocks,
  getEditorText,
  isEditorEmpty,
  handleImageUpload,
  MAX_FILE_SIZE,
} from './lib/blockNoteUtils';
