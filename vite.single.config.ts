import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

// Amb doble clic (file://) el navegador no deixa llegir fitxers: models i àudio van dins de l'HTML
const data = (path: string, type: string) => `data:${type};base64,${readFileSync(path).toString('base64')}`;
const inlineMedia = () => ({
  name: 'inline-media',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    if (!id.endsWith('pipeline/manifest.ts')) return;
    const audio = Object.fromEntries(readdirSync('public/assets/audio').filter((f) => f.endsWith('.ogg')).map((f) => [f, data(`public/assets/audio/${f}`, 'audio/ogg')]));
    const helper = /const a = \(file: string\) => [^\n]+;/;
    if (!helper.test(code)) throw new Error('manifest.ts ha canviat: revisa inline-media');
    return code
      .replace(helper, `const INLINE_OGG: Record<string, string> = ${JSON.stringify(audio)};\nconst a = (file: string) => INLINE_OGG[file] ?? '';`)
      .replace(/`\$\{BASE\}(assets\/models\/[^`]+)`/g, (m, p) => (existsSync(`public/${p}`) ? JSON.stringify(data(`public/${p}`, 'model/gltf-binary')) : m));
  },
});

// Build d'un sol fitxer HTML (per a Moodle o per obrir amb doble clic): npm run build:single
export default defineConfig({
  css: { postcss: { plugins: [] } },
  publicDir: false,
  plugins: [inlineMedia(), react(), tailwindcss(), viteSingleFile()],
  base: './',
  build: { outDir: 'dist-single', assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 4000 },
});
