import { defineConfig } from '@playwright/test';

// 使用系统已安装的 Microsoft Edge（channel: msedge），不下载额外浏览器。
// 测试对象是生产构建产物：先 npm run build，再由 webServer 启动 astro preview。
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  workers: 4,
  reporter: [['list'], ['json', { outputFile: 'reports/e2e-results.json' }]],
  use: { baseURL: 'http://localhost:4387', channel: 'msedge', locale: 'zh-CN' },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4387/',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
