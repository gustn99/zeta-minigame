import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { tailwindPlugin } from '../../scripts/tailwind.mjs';
import { serveExtension } from './extension.mjs';

const html = await readFile(new URL('./chat.html', import.meta.url), 'utf8');

const sources = await Promise.all([false, true].map(async useMock => {
  const { outputFiles } = await build({
    entryPoints: ['src/content.tsx'], bundle: true, write: false, minify: true,
    plugins: [tailwindPlugin, {
      name: 'test-configuration-source',
      setup(builder) {
        builder.onLoad({ filter: /configurationSource\.ts$/ }, async ({ path }) => ({
          contents: (await readFile(path, 'utf8')).replace(/const useMock = (true|false);/, `const useMock = ${useMock};`),
          loader: 'ts',
        }));
      },
    }],
    define: { 'process.env.NODE_ENV': '"production"' },
  });

  return outputFiles[0].text;
}));

const host = (conversation) => `<!doctype html><html lang="ko"><meta charset="utf-8"><title>제타 연결 테스트</title>
<style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style>
<button onclick="history.pushState({},'', '/ko/rooms/room-b')">다른 채팅방으로 이동</button>
<iframe title="scene" src="https://frame.pingpong.ai/v1/index.html?conversation=${encodeURIComponent(conversation)}"></iframe>
<script src="/content.js"></script></html>`;

export async function openChat(page, { conversation = 'long', roomPath = '/ko/rooms/room-a', apiKeyConfigured = true, failOpen = false, useMock = false } = {}) {
  // 실제 서비스로 요청을 보내지 않고 두 출처의 응답을 고정된 테스트 문서로 대체한다.
  await page.context().route('**/*', route => route.abort());
  await serveExtension(page.context(), { apiKeyConfigured, failOpen });
  const source = sources[useMock ? 1 : 0];

  await page.context().route('https://zeta-ai.io/**', route => route.fulfill({
    contentType: route.request().url().endsWith('/content.js') ? 'text/javascript' : 'text/html',
    body: route.request().url().endsWith('/content.js') ? source : host(conversation),
  }));

  await page.context().route('https://frame.pingpong.ai/**', route => route.fulfill({
    contentType: route.request().url().endsWith('/content.js') ? 'text/javascript' : 'text/html',
    body: route.request().url().endsWith('/content.js') ? source : html,
  }));

  await page.goto(`https://zeta-ai.io${roomPath}`);
}
