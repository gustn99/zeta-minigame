import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { tailwindPlugin } from '../../scripts/tailwind.mjs';
import { interactionResponse } from '../fixtures/drawing.mjs';

const html = await readFile(new URL('../../options.html', import.meta.url), 'utf8');
const { outputFiles } = await build({
  entryPoints: ['src/options.tsx', 'src/background.ts'], outdir: 'test-build',
  bundle: true, write: false, minify: true, plugins: [tailwindPlugin],
  define: { 'process.env.NODE_ENV': '"production"' },
});
const options = outputFiles.find(file => file.path.endsWith('/options.js')).text;
const background = outputFiles.find(file => file.path.endsWith('/background.js')).text;
const configuredContexts = new WeakSet();

export const settingsUrl = 'https://extension.test/options.html';

// 실제 확장 저장소나 사용자 키 대신 테스트별 합성 값만 사용한다.
export async function serveExtension(context, { apiKeyConfigured = true, failSave = false, failOpen = false } = {}) {
  await context.route('https://generativelanguage.googleapis.com/**', route => route.fulfill({ json: interactionResponse() }));

  await context.route('https://extension.test/**', route => route.fulfill({
    contentType: route.request().url().endsWith('/options.js') ? 'text/javascript' : 'text/html',
    body: route.request().url().endsWith('/options.js') ? options : html,
  }));

  if (configuredContexts.has(context)) return;
  configuredContexts.add(context);

  const storage = apiKeyConfigured ? { geminiApiKey: 'synthetic-existing-key' } : {};
  await context.exposeBinding('__testExtensionStorage', (_source, operation, payload) => {
    if (operation === 'get') return { [payload]: storage[payload] };
    if (operation === 'set') {
      if (failSave) throw new Error('synthetic-storage-failure');
      Object.assign(storage, payload);
    }
    if (operation === 'remove') delete storage[payload];
  });

  await context.addInitScript({ content: `
    (() => {
      const listeners = [];
      const connections = [];

      function event() {
        const callbacks = new Set();
        return {
          addListener: callback => callbacks.add(callback),
          removeListener: callback => callbacks.delete(callback),
          emit: value => [...callbacks].forEach(callback => callback(value)),
        };
      }

      function connect({ name }) {
        let connected = true;
        const client = { name, onMessage: event(), onDisconnect: event() };
        const worker = { name, sender: { id: 'test-extension', url: location.href }, onMessage: event(), onDisconnect: event() };

        client.postMessage = value => queueMicrotask(() => { if (connected) worker.onMessage.emit(structuredClone(value)); });
        worker.postMessage = value => queueMicrotask(() => { if (connected) client.onMessage.emit(structuredClone(value)); });
        client.disconnect = worker.disconnect = () => {
          if (!connected) return;
          connected = false;
          queueMicrotask(() => { client.onDisconnect.emit(); worker.onDisconnect.emit(); });
        };

        queueMicrotask(() => connections.forEach(listener => listener(worker)));
        return client;
      }

      window.chrome = {
        storage: { local: {
          setAccessLevel: async () => {},
          get: key => window.__testExtensionStorage('get', key),
          set: values => window.__testExtensionStorage('set', values),
          remove: key => window.__testExtensionStorage('remove', key),
        } },
        runtime: {
          id: 'test-extension',
          onMessage: { addListener: listener => listeners.push(listener) },
          onConnect: { addListener: listener => connections.push(listener) },
          connect,
          openOptionsPage: async () => {
            if (${failOpen}) throw new Error('synthetic-open-failure');
            window.open('${settingsUrl}', '_blank');
          },
          sendMessage: message => new Promise((resolve, reject) => {
            try {
              const pending = listeners.some(listener => listener(message, { id: 'test-extension' }, resolve) === true);
              if (!pending) reject(new Error('no-response'));
            } catch (error) { reject(error); }
          }),
        },
      };
    })();
    ${background}
  ` });
}
