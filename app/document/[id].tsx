import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Alert, Share, useColorScheme } from 'react-native';
import { useLocalSearchParams, useRouter, type ErrorBoundaryProps } from 'expo-router';

import EditorDOM from '../../components/dom/EditorDOM';
import { FormattingToolbar } from '../../components/native/FormattingToolbar';
import { GuestBanner } from '../../components/native/GuestBanner';
import { ChatSidebar } from '../../components/native/ChatSidebar';
import { TopBar } from '../../components/native/TopBar';
import { API_BASE_URL, HOCUSPOCUS_URL } from '../../config';
import { docsService, exportDocument, type ExportFormat } from '../../services/docs';
import { useEditorBridgeStore } from '../../stores/editorBridgeStore';
import { lightTheme, darkTheme, colors } from '../../theme';

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.centerContainer}>
      <Ionicons name="alert-circle-outline" size={64} color={colors.error[500]} />
      <Text style={styles.errorTitle}>{error.message || 'An error occurred'}</Text>
      <TouchableOpacity
        style={[styles.backButton, { backgroundColor: colors.primary[600] }]}
        onPress={retry}
      >
        <Text style={styles.backButtonText}>Try again</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function DocumentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? darkTheme : lightTheme;

  const [initialTitle, setInitialTitle] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const store = useEditorBridgeStore;
  const pendingAction = store((s) => s.pendingAction);
  const actionCounter = store((s) => s.actionCounter);

  // Load document metadata
  useEffect(() => {
    const load = async () => {
      if (!id) {
        setError('No document ID');
        setIsLoading(false);
        return;
      }

      // Fetch document metadata for initial title
      try {
        const doc = await docsService.fetchDocument(id);
        if (doc) {
          setInitialTitle(doc.title);
          store.getState().setDocumentTitle(doc.title);
        }
      } catch {
        // Non-critical -- DOM component will still work
      }

      setIsLoading(false);
    };

    load();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bridge callbacks: DOM -> Native
  const handleConnectionStatusChange = useCallback(async (status: string) => {
    store.getState().setConnectionStatus(status as 'connected' | 'syncing' | 'disconnected');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTitleChange = useCallback(async (title: string) => {
    store.getState().setDocumentTitle(title);
    // Persist title change via API
    if (id) {
      try {
        await docsService.updateDocument(id, { title });
      } catch {
        // Silently fail -- title is already updated in UI
      }
    }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCanEditChange = useCallback(async (canEdit: boolean) => {
    store.getState().setCanEdit(canEdit);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDocumentLoaded = useCallback(async (doc: { title: string; canEdit: boolean }) => {
    store.getState().setDocumentMeta(doc.title, doc.canEdit);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChatMessagesChange = useCallback(async (messagesJson: string) => {
    try {
      const parsed = JSON.parse(messagesJson);
      // Don't clear existing messages with empty array -- happens during DOM re-init
      if (parsed.length === 0 && store.getState().chatMessages.length > 0) return;
      store.getState().setChatMessages(parsed);
    } catch {
      // Ignore parse errors
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLocalUserIdChange = useCallback(async (userId: string) => {
    store.getState().setLocalUserId(userId);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTypingUsersChange = useCallback(async (usersJson: string) => {
    try {
      store.getState().setTypingUsers(JSON.parse(usersJson));
    } catch {
      // Ignore parse errors
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleActiveStylesChange = useCallback(async (stylesJson: string) => {
    try {
      store.getState().setActiveFormatting(JSON.parse(stylesJson));
    } catch {
      // Ignore parse errors
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle openShare action from native top bar
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);

  const handleShareLink = async () => {
    const title = store.getState().documentTitle || 'Document';
    const shareUrl = `${API_BASE_URL.replace('/api', '')}/document/${id}`;
    try {
      await Share.share({
        message: shareUrl,
        title,
      });
    } catch {
      // User cancelled or share failed -- non-critical
    }
  };

  const handleExport = async (format: ExportFormat) => {
    if (exportingFormat) return;
    setExportingFormat(format);
    try {
      const title = store.getState().documentTitle || 'Document';
      await exportDocument(id!, title, format);
    } catch (err) {
      Alert.alert(
        'Export failed',
        err instanceof Error ? err.message : 'Unknown error'
      );
    } finally {
      setExportingFormat(null);
    }
  };

  const showExportFormatPicker = () => {
    Alert.alert('Export', 'Choose format:', [
      { text: 'Word (.docx)', onPress: () => handleExport('docx') },
      { text: 'PDF (.pdf)', onPress: () => handleExport('pdf') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  useEffect(() => {
    if (pendingAction?.type !== 'openShare') return;
    store.getState().clearPendingAction();

    Alert.alert('Share', 'How would you like to share this document?', [
      { text: 'Share link', onPress: handleShareLink },
      { text: 'Export', onPress: showExportFormatPicker },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, [pendingAction, actionCounter]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Native network proxy for DOM WebView (bypasses CORS) ---

  const handleProxyFetch = useCallback(
    async (url: string, options?: string) => {
      const opts = options ? JSON.parse(options) : {};
      const headers: Record<string, string> = { ...opts.headers };
      const response = await fetch(url, { ...opts, headers });
      const headersObj: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headersObj[key] = value;
      });
      return JSON.stringify({
        status: response.status,
        statusText: response.statusText,
        headers: headersObj,
        body: await response.text(),
      });
    },
    []
  );

  // WebSocket proxy: native manages the real WS, DOM communicates via async props
  const wsRef = useRef<WebSocket | null>(null);
  const wsMessageQueue = useRef<string[]>([]);
  const wsResolvers = useRef<Array<(msg: string) => void>>([]);

  const handleWsOpen = useCallback(async (url: string, protocols?: string) => {
    // Close any existing connection to prevent zombie sockets
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      wsRef.current.onmessage = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    wsMessageQueue.current = [];
    wsResolvers.current.forEach(r => r('__close__'));
    wsResolvers.current = [];

    return new Promise<string>((resolve, reject) => {
      const ws = protocols ? new WebSocket(url, protocols) : new WebSocket(url);
      wsRef.current = ws;
      ws.binaryType = 'arraybuffer';

      ws.onopen = () => {
        resolve('open');
      };
      ws.onerror = () => {
        reject(new Error('ws-error'));
      };
      ws.onclose = (e) => {
        if (e.code !== 1000) {
          console.warn('[NativeWS] closed unexpectedly:', e.code, e.reason);
        }
        const resolver = wsResolvers.current.shift();
        if (resolver) resolver('__close__');
        else wsMessageQueue.current.push('__close__');
      };
      ws.onmessage = (e) => {
        let b64: string;
        if (e.data instanceof ArrayBuffer) {
          const bytes = new Uint8Array(e.data);
          let binary = '';
          for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          b64 = btoa(binary);
        } else {
          b64 = 'str:' + btoa(unescape(encodeURIComponent(e.data)));
        }
        const resolver = wsResolvers.current.shift();
        if (resolver) {
          resolver(b64);
        } else {
          wsMessageQueue.current.push(b64);
        }
      };
    });
  }, []);

  const handleWsSend = useCallback(async (b64: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    if (b64.startsWith('str:')) {
      wsRef.current.send(decodeURIComponent(escape(atob(b64.slice(4)))));
    } else {
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      wsRef.current.send(bytes.buffer);
    }
  }, []);

  const handleWsReceive = useCallback(async () => {
    const queued = wsMessageQueue.current.shift();
    if (queued) return queued;
    return new Promise<string>((resolve) => wsResolvers.current.push(resolve));
  }, []);

  const handleWsClose = useCallback(async () => {
    wsRef.current?.close();
    wsRef.current = null;
  }, []);

  if (isLoading) {
    return <View style={[styles.container, { backgroundColor: theme.background }]} />;
  }

  if (error) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: theme.background }]}>
        <Ionicons name="alert-circle-outline" size={64} color={colors.error[500]} />
        <Text style={[styles.errorTitle, { color: theme.text }]}>
          {error || 'An error occurred'}
        </Text>
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.primary[600] }]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={20} color="white" />
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />

      <TopBar />
      <FormattingToolbar />
      <GuestBanner />

      <View style={styles.editorContainer}>
        <EditorDOM
          documentId={id!}
          userId="anonymous"
          userName="Anonymous"
          userEmail=""
          initialTitle={initialTitle}
          hocuspocusUrl={HOCUSPOCUS_URL}
          apiBaseUrl={API_BASE_URL}
          colorScheme={colorScheme === 'dark' ? 'dark' : 'light'}
          onConnectionStatusChange={handleConnectionStatusChange}
          onTitleChange={handleTitleChange}
          onCanEditChange={handleCanEditChange}
          onDocumentLoaded={handleDocumentLoaded}
          onChatMessagesChange={handleChatMessagesChange}
          onLocalUserIdChange={handleLocalUserIdChange}
          onTypingUsersChange={handleTypingUsersChange}
          onActiveStylesChange={handleActiveStylesChange}
          proxyFetch={handleProxyFetch}
          wsOpen={handleWsOpen}
          wsSend={handleWsSend}
          wsReceive={handleWsReceive}
          wsClose={handleWsClose}
          pendingAction={pendingAction}
          actionCounter={actionCounter}
          dom={{ scrollEnabled: false }}
        />
      </View>

      <ChatSidebar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  editorContainer: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
