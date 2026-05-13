import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      vue(),
      createSvgIconsPlugin({
        iconDirs: [path.resolve(process.cwd(), 'src/assets/icons')],
        symbolId: 'icon-[dir]-[name]',
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    base: env.VITE_BASE_URL || '/student/',
    
    // ================== 新增这一段 server 配置 ==================
 server: {
  proxy: {
    '/api': {
      // 1. 目标地址只写到域名
      target: 'https://dashscope.aliyuncs.com',
      changeOrigin: true,
      // 2. 修正后的重写规则
      // 把前端请求的 /api/v1/... 替换成 阿里云需要的 /compatible-mode/v1/...
      rewrite: (path) => path.replace(/^\/api/, '/compatible-mode')
    },
  },
},
    // ========================================================
    
    worker: {
      format: 'es',
    },
  }
})