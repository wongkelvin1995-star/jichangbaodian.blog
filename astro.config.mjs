import { defineConfig } from 'astro/config';

// 唯一规范域名；统一尾斜线；纯静态输出（SSG）。
export default defineConfig({
  site: 'https://jichangbaodian.blog',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
  devToolbar: { enabled: false },
});
