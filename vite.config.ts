import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    build: {
      chunkSizeWarningLimit: 1600,
      modulePreload: {
        resolveDependencies(_filename, deps) {
          return deps.filter(
            (dep) =>
              !dep.includes('vendor-gsap') &&
              !dep.includes('vendor-motion') &&
              !dep.includes('vendor-uisdk') &&
              !dep.includes('vendor-lenis') &&
              !dep.includes('vendor-three'),
          );
        },
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/node_modules/three/') || id.includes('/node_modules/@react-three/')) {
              return 'vendor-three';
            }
            if (
              id.includes('/node_modules/motion/') ||
              id.includes('/node_modules/framer-motion/') ||
              id.includes('/node_modules/motion-dom/') ||
              id.includes('/node_modules/motion-utils/')
            ) {
              return 'vendor-motion';
            }
            if (id.includes('/node_modules/gsap/')) return 'vendor-gsap';
            if (id.includes('/node_modules/lenis/')) return 'vendor-lenis';
            if (id.includes('/node_modules/@ui-sdk/')) {
              if (
                id.includes('/popover') ||
                id.includes('/slider') ||
                id.includes('/switch') ||
                id.includes('/popup') ||
                id.includes('/toast') ||
                id.includes('/tabs') ||
                id.includes('/segmented-control') ||
                id.includes('/select') ||
                id.includes('/toolbar') ||
                id.includes('/field') ||
                id.includes('/command') ||
                id.includes('/dialog') ||
                id.includes('/alert-dialog') ||
                id.includes('/accordion') ||
                id.includes('/menu') ||
                id.includes('/input') ||
                id.includes('/checkbox')
              ) {
                return undefined;
              }
              return 'vendor-uisdk';
            }
            if (id.includes('/node_modules/lucide-react/')) return 'vendor-icons';
            if (
              /\/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|react-helmet-async)\//.test(
                id,
              )
            ) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
