import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 开发模式（npm run dev）下，页面在 5173 端口，Express 接口在 3000 端口。
// 这里把 /api 开头的请求转给 3000，所以 React 代码里直接写 /api/tasks 就行
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
