import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { mdsvex } from 'mdsvex';
import path from 'node:path';
import { defineConfig } from 'vite';

/** @type {import('mdsvex').MdsvexOptions} */
const mdsvexOptions = {
  extensions: ['.svx'],
  layout: {
    // mdsvex 0.x emits the layout path as a bare import; give it an absolute path
    // so the generated import resolves from any page file.
    runbook: path.resolve(import.meta.dirname, 'src/lib/layouts/runbook.svelte'),
  },
};

export default defineConfig({
  plugins: [
    sveltekit({
      extensions: ['.svelte', '.svx'],
      preprocess: [vitePreprocess(), mdsvex(mdsvexOptions)],
      adapter: adapter({
        pages: 'build',
        assets: 'build',
        fallback: undefined,
      }),
      alias: {
        '#lib': 'src/lib',
      },
      prerender: {
        entries: ['*'],
      },
    }),
  ],
});
