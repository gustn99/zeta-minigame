import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

// CSS를 문자열로 번들링해 Shadow DOM 안에만 삽입한다.
export const tailwindPlugin = {
  name: 'tailwind-shadow-styles',
  setup(builder) {
    builder.onLoad({ filter: /\.css$/ }, async ({ path: filename }) => {
      const source = await readFile(filename, 'utf8');
      const result = await postcss([tailwind()]).process(source, { from: filename });

      const sourceDir = path.resolve('src');
      const sources = await readdir(sourceDir, { recursive: true });

      return {
        contents: result.css,
        loader: 'text',
        // JSX 클래스 변경과 토큰 변경 모두 CSS 재생성 대상으로 포함한다.
        watchFiles: [filename, ...sources.filter(p => /\.(tsx?|css)$/.test(p)).map(p => path.join(sourceDir, p))],
        watchDirs: [sourceDir, path.join(sourceDir, 'styles')],
      };
    });
  },
};
