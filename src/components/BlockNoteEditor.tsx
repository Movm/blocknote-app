import { useEffect, useMemo, useRef, useState, useCallback, memo } from 'react';
import {
  BlockNoteEditor as BlockNoteEditorCore,
  BlockNoteSchema,
  defaultBlockSpecs,
  defaultInlineContentSpecs,
  defaultStyleSpecs,
} from '@blocknote/core';
import {
  useCreateBlockNote,
  FormattingToolbar,
  FormattingToolbarController,
  SuggestionMenuController,
  getDefaultReactSlashMenuItems,
  getFormattingToolbarItems,
} from '@blocknote/react';
import { filterSuggestionItems } from '@blocknote/core/extensions';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/core/fonts/inter.css';
import '@blocknote/mantine/style.css';
import * as Y from 'yjs';
import { HocuspocusProvider } from '@hocuspocus/provider';

import { getTemplateContent } from '../lib/templates';
import { isEditorEmpty } from '../lib/blockNoteUtils';
import { useEditorAdapter } from '../context/EditorContext';
import { useIsTouchDevice } from '../hooks/useIsTouchDevice';
import './BlockNoteEditor.css';

export interface BlockNoteEditorProps {
  documentId: string;
  initialContent?: string;
  documentSubtype?: string;
  editable?: boolean;
  showComments?: boolean;
  ydoc?: Y.Doc;
  provider?: HocuspocusProvider | null;
  isSynced?: boolean;
  onEditorReady?: (editor: BlockNoteEditorCore) => void;
  useStaticFormattingToolbar?: boolean;
  hideFormattingToolbar?: boolean;
  onActiveStylesChange?: (stylesJson: string) => void;
}

interface CollaborationUser {
  id: string;
  name: string;
  color: string;
}

const EDITOR_DOM_ATTRIBUTES = {
  editor: { class: 'blocknote-editor-content' },
} as const;

const schema = BlockNoteSchema.create({
  blockSpecs: defaultBlockSpecs,
  inlineContentSpecs: defaultInlineContentSpecs,
  styleSpecs: defaultStyleSpecs,
});

const BlockNoteEditorInner = ({
  documentId,
  initialContent = '',
  documentSubtype = 'blank',
  editable = true,
  ydoc,
  provider,
  isSynced = false,
  onEditorReady,
  useStaticFormattingToolbar = false,
  hideFormattingToolbar = false,
  onActiveStylesChange,
}: BlockNoteEditorProps) => {
  const adapter = useEditorAdapter();
  const isTouchDevice = useIsTouchDevice();
  const staticToolbar = useStaticFormattingToolbar || isTouchDevice;
  const hasInitialized = useRef(false);
  const [isReady, setIsReady] = useState(false);

  const collaborationUser = useMemo(() => {
    if (!provider?.awareness) return null;

    const localState = provider.awareness.getLocalState();
    return (localState?.user as CollaborationUser) || null;
  }, [provider?.awareness]);

  const fragment = useMemo(() => {
    if (!ydoc) return undefined;
    return ydoc.getXmlFragment('document-store');
  }, [ydoc]);

  const collaborationOptions = useMemo(() => {
    if (!provider || !fragment || !collaborationUser) return undefined;

    const awareness = provider.awareness;
    if (!awareness) return undefined;

    return {
      provider: provider as any,
      fragment,
      user: {
        name: collaborationUser.name,
        color: collaborationUser.color,
      },
      showCursorLabels: 'activity' as const,
    };
  }, [provider, fragment, collaborationUser]);

  const editor = useCreateBlockNote(
    {
      schema,
      extensions: [],
      collaboration: collaborationOptions,
      domAttributes: EDITOR_DOM_ATTRIBUTES,
    },
    [collaborationOptions]
  );

  useEffect(() => {
    if (!editor) return;

    editor.isEditable = editable;
  }, [editor, editable]);

  useEffect(() => {
    if (!editor) return;

    setIsReady(true);

    const timeoutId = setTimeout(() => {
      if (onEditorReady) {
        onEditorReady(editor as unknown as BlockNoteEditorCore);
      }
    }, 0);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [editor, documentId, onEditorReady]);

  useEffect(() => {
    if (!editor || hasInitialized.current) return;

    if (ydoc) {
      if (!provider || !isSynced) return;
    }

    if (ydoc && fragment) {
      if (!isEditorEmpty(editor as unknown as BlockNoteEditorCore)) {
        hasInitialized.current = true;
        return;
      }
    }

    const templateContent = getTemplateContent(documentSubtype);
    const contentToUse = initialContent?.trim()
      ? initialContent
      : templateContent || '';

    const initializeWithContent = async () => {
      try {
        const blocks = await editor.tryParseHTMLToBlocks(contentToUse);
        if (blocks && blocks.length > 0) {
          editor.replaceBlocks(editor.document, blocks);
        }
        hasInitialized.current = true;
      } catch (error) {
        console.error('[BlockNoteEditor] Failed to parse initial content:', error);
        hasInitialized.current = true;
      }
    };

    initializeWithContent();
  }, [editor, initialContent, documentSubtype, isSynced, ydoc, fragment, provider]);

  // Report active styles to native via callback
  const onActiveStylesChangeRef = useRef(onActiveStylesChange);
  onActiveStylesChangeRef.current = onActiveStylesChange;

  useEffect(() => {
    if (!editor || !onActiveStylesChangeRef.current) return;

    const unsubscribe = (
      editor as unknown as { onSelectionChange: (cb: () => void) => () => void }
    ).onSelectionChange(() => {
      const ed = editor as unknown as {
        getActiveStyles: () => Record<string, boolean | string>;
        getTextCursorPosition: () => { block: { type: string; props: Record<string, unknown> } };
        getSelectedText: () => string;
      };
      try {
        const styles = ed.getActiveStyles();
        const cursor = ed.getTextCursorPosition();
        const selectedText = ed.getSelectedText();
        onActiveStylesChangeRef.current!(
          JSON.stringify({
            hasSelection: selectedText.length > 0,
            ...styles,
            blockType: cursor?.block?.type || 'paragraph',
            blockProps: cursor?.block?.props || {},
          })
        );
      } catch {
        // editor not ready
      }
    });

    return unsubscribe;
  }, [editor, isSynced]);

  // Listen for formatting actions from native (via CustomEvent bridge)
  useEffect(() => {
    if (!editor) return;

    const handleFormatAction = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      const ed = editor as unknown as {
        toggleStyles: (s: Record<string, boolean>) => void;
        updateBlock: (block: unknown, update: Record<string, unknown>) => void;
        getTextCursorPosition: () => { block: unknown };
      };
      try {
        if (detail.action === 'toggleStyle') {
          ed.toggleStyles({ [detail.style]: true });
        } else if (detail.action === 'setBlockType') {
          const block = ed.getTextCursorPosition()?.block;
          if (block) ed.updateBlock(block, { type: detail.blockType, props: detail.props });
        } else if (detail.action === 'setAlignment') {
          const block = ed.getTextCursorPosition()?.block;
          if (block) ed.updateBlock(block, { props: { textAlignment: detail.alignment } });
        }
      } catch {
        // editor not ready
      }
    };

    window.addEventListener('format-action', handleFormatAction);
    return () => {
      window.removeEventListener('format-action', handleFormatAction);
    };
  }, [editor]);

  const handleUploadFile = useCallback(async (file: File) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return '/images/tiptap-ui-placeholder-image.jpg';
  }, []);

  if (!editor) {
    return <div className="blocknote-loading">Loading editor...</div>;
  }

  return (
    <div className={`blocknote-wrapper${staticToolbar ? ' blocknote-static-toolbar' : ''}`}>
      <BlockNoteView editor={editor} theme="light" formattingToolbar={false} slashMenu={false}>
        {hideFormattingToolbar ? null : staticToolbar ? (
          <FormattingToolbar>
            {getFormattingToolbarItems()}
          </FormattingToolbar>
        ) : (
          <FormattingToolbarController
            formattingToolbar={() => (
              <FormattingToolbar>
                {getFormattingToolbarItems()}
              </FormattingToolbar>
            )}
          />
        )}
        <SuggestionMenuController
          triggerCharacter="/"
          getItems={async (query) =>
            filterSuggestionItems(
              getDefaultReactSlashMenuItems(editor),
              query
            )
          }
        />
      </BlockNoteView>
    </div>
  );
};

export const BlockNoteEditor = memo(BlockNoteEditorInner);
