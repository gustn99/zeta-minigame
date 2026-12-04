import { context, build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
import { tailwindPlugin } from './tailwind.mjs';

await mkdir('dist', { recursive: true });
await copyFile('manifest.json', 'dist/manifest.json');
await copyFile('options.html', 'dist/options.html');

const options = {
  entryPoints: ['src/content.tsx', 'src/options.tsx', 'src/background.ts'],
  outdir: 'dist',
  bundle: true,
  plugins: [tailwindPlugin],
  format: 'iife',
  target: 'chrome120',
  define: { 'process.env.NODE_ENV': '"production"' },
  minify: true,
  legalComments: 'eof',
  logLevel: 'info',
};

if (process.argv.includes('--watch')) {
  const watcher = await context(options);
  await watcher.watch();

  console.log('변경 감지 중. 빌드 후 확장을 새로고침하고 제타 탭도 새로고침하세요.');
} else {
  await build(options);
}
