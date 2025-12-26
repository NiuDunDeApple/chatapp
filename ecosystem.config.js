module.exports = {
  apps: [
    {
      name: 'langgraphjs-chat-app',
      script: 'node_modules/next/dist/bin/next',
      args: 'start',
      cwd: __dirname,
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3100,
        // 大写版本（某些库使用）
        HTTP_PROXY: 'http://10.0.0.4:7890',
        HTTPS_PROXY: 'http://10.0.0.4:7890',
        // 小写版本（Node.js 标准，大多数库使用）
        http_proxy: 'http://10.0.0.4:7890',
        https_proxy: 'http://10.0.0.4:7890',
        // 不设置 ALL_PROXY，避免与 HTTP/HTTPS 代理冲突
        NO_PROXY: 'localhost,127.0.0.1',
        no_proxy: 'localhost,127.0.0.1'
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3100,
        HTTP_PROXY: 'http://10.0.0.4:7890',
        HTTPS_PROXY: 'http://10.0.0.4:7890',
        http_proxy: 'http://10.0.0.4:7890',
        https_proxy: 'http://10.0.0.4:7890',
        NO_PROXY: 'localhost,127.0.0.1',
        no_proxy: 'localhost,127.0.0.1'
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      log_date_format: 'YYYY-MM-DD HH:mm Z',
      merge_logs: true,
      kill_timeout: 30000,
      wait_ready: true,
      listen_timeout: 10000
    }
  ]
};