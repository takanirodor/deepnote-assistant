import { app, BrowserWindow, ipcMain, screen, shell } from 'electron';
import path from 'node:path';
import { getElectronOpenAiEnv, getElectronWebSearchEnv } from './env';
import { createOpenAiResponse } from '../src/features/connectors/openAiClient';
import { searchWithTavily } from '../src/features/connectors/tavilySearchClient';
import { handleOpenUrlRequest } from './openUrlHandler';
import { ensureBookmarkStore } from './bookmarkStore';
import { registerBookmarkIpcHandlers } from './bookmarkIpc';

const WINDOW_WIDTH = 390;
const WINDOW_HEIGHT = 460;
const WINDOW_MARGIN = 24;

ipcMain.handle(
  'jarvis:openai-response',
  async (_event, request: { input?: unknown; model?: unknown }) => {
    const input = typeof request.input === 'string' ? request.input : '';
    const requestedModel = typeof request.model === 'string' ? request.model : undefined;
    const env = getElectronOpenAiEnv();

    if (!env.apiKey?.trim()) {
      throw new Error('OPENAI_API_KEY is not configured.');
    }

    return createOpenAiResponse({
      apiKey: env.apiKey,
      model: requestedModel?.trim() || env.model,
      input
    });
  }
);

ipcMain.handle(
  'jarvis:web-search',
  async (_event, request: { query?: unknown; maxResults?: unknown }) => {
    const query = typeof request.query === 'string' ? request.query : '';
    const maxResults = typeof request.maxResults === 'number' ? request.maxResults : undefined;
    const env = getElectronWebSearchEnv();

    if (!env.apiKey?.trim()) {
      throw new Error('WEB_SEARCH_API_KEY is not configured.');
    }

    return searchWithTavily({
      apiKey: env.apiKey,
      query,
      maxResults
    });
  }
);

ipcMain.handle('jarvis:open-url', async (_event, request: { url?: unknown }) =>
  handleOpenUrlRequest(request, (url) => shell.openExternal(url))
);

registerBookmarkIpcHandlers(ipcMain);

function createWindow(): void {
  getElectronOpenAiEnv();

  const display = screen.getPrimaryDisplay();
  const workArea = display.workArea;

  const mainWindow = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    x: workArea.x + workArea.width - WINDOW_WIDTH - WINDOW_MARGIN,
    y: workArea.y + workArea.height - WINDOW_HEIGHT - WINDOW_MARGIN,
    title: 'Jarvis Assistant',
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: false,
    skipTaskbar: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }
}

app.whenReady().then(() => {
  void ensureBookmarkStore().finally(() => {
    createWindow();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
