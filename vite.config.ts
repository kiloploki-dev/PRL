import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {existsSync, readdirSync} from 'node:fs';

// Textures PBR opcionals que existeixen de debò a public/assets/textures: així el navegador no demana (ni registra com a 404) les que no hi són
const pbrFiles = (): string[] => {
  const root = 'public/assets/textures';
  if (!existsSync(root)) return [];
  return readdirSync(root, {withFileTypes: true}).filter((d) => d.isDirectory())
    .flatMap((d) => readdirSync(`${root}/${d.name}`).filter((f) => /\.(jpg|png)$/.test(f)).map((f) => `${d.name}/${f}`));
};

export default defineConfig(() => {
  return {
    define: {__PBR_FILES__: JSON.stringify(pbrFiles())},
    // Evita que Vite use un postcss.config.js de carpetas superiores (p. ej. Descargas).
    // Tailwind v4 ya va por el plugin @tailwindcss/vite.
    css: {postcss: {plugins: []}},
    plugins: [
      react(),
      tailwindcss(),
    ],
    build: {
      rolldownOptions: {
        output: {
          // three.js en trossos propis: es queden a la memòria cau encara que canviï el joc
          codeSplitting: {groups: [
            {name: 'three-core', test: /node_modules[\\/]three[\\/]build[\\/]three\.core/},
            {name: 'three-gpu', test: /node_modules[\\/]three[\\/]/},
          ]},
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
