import { contextBridge, ipcRenderer } from 'electron';
import { getElectronOpenAiEnv, getElectronWebSearchEnv } from './env';

const openAiEnv = getElectronOpenAiEnv();
const webSearchEnv = getElectronWebSearchEnv();

contextBridge.exposeInMainWorld('jarvis', {
  appName: 'Jarvis Assistant',
  openAi: {
    hasApiKey: Boolean(openAiEnv.apiKey?.trim()),
    model: openAiEnv.model
  },
  webSearch: {
    hasApiKey: Boolean(webSearchEnv.apiKey?.trim()),
    provider: webSearchEnv.provider
  },
  generateOpenAiResponse: (input: string, model: string) =>
    ipcRenderer.invoke('jarvis:openai-response', { input, model }) as Promise<string>,
  searchWeb: (request: { query: string; maxResults?: number }) =>
    ipcRenderer.invoke('jarvis:web-search', request) as Promise<
      Array<{
        title: string;
        url: string;
        snippet: string;
      }>
    >,
  openExternalUrl: (url: string) =>
    ipcRenderer.invoke('jarvis:open-url', { url }) as Promise<unknown>,
  bookmarks: {
    read: () => ipcRenderer.invoke('jarvis:bookmarks:read') as Promise<unknown>,
    write: (bookmarks: unknown) =>
      ipcRenderer.invoke('jarvis:bookmarks:write', bookmarks) as Promise<unknown>
  }
});
