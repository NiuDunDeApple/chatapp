/**
 * Code Preview Panel 组件
 *
 * 负责在 iframe 沙箱中执行 React 代码
 * 使用 Babel Standalone 转译 JSX
 */

'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { CanvasArtifact, CanvasStatus } from '../../canvas/canvas-types';

interface CodePreviewPanelProps {
  code: string;
  artifact: CanvasArtifact;
  activeTab: 'preview' | 'console' | 'error';
  consoleOutput: string[];
  executionError: string;
  onStatusChange: (status: CanvasStatus) => void;
  onConsoleOutput: (logs: string[]) => void;
  onError: (error: string) => void;
}

/**
 * 生成 iframe HTML 模板
 */
function generateIframeHTML(code: string, icons: string[] = []): string {
  // 常用 lucide 图标的 SVG 路径数据
  const iconPaths: Record<string, string> = {
    Plus: 'M5 12h14M12 5v14',
    Minus: 'M5 12h14',
    X: 'M18 6L6 18M6 6l12 12',
    Check: 'M20 6L9 17l-5-5',
    ChevronRight: 'M9 18l6-6-6-6',
    ChevronLeft: 'M15 18l-6-6 6-6',
    ChevronDown: 'M6 9l6 6 6-6',
    ChevronUp: 'M18 15l-6-6-6 6',
    Search: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
    Settings:
      'M12 15a3 3 0 100-6 3 3 0 000 6z M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z',
    Trash:
      'M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2',
    Edit: 'M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z',
    Copy: 'M8 17.929H6c-1.105 0-2-.912-2-2.036V5.036C4 3.91 4.895 3 6 3h8c1.105 0 2 .911 2 2.036v1.866m-6 .17h8c1.105 0 2 .91 2 2.035v10.857C20 21.09 19.105 22 18 22h-8c-1.105 0-2-.911-2-2.036V9.107c0-1.124.895-2.036 2-2.036z',
    Download: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3',
    Upload: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12',
    Play: 'M5 3l14 9-14 9V3z',
    Pause: 'M10 4H6v16h4V4zm8 0h-4v16h4V4z',
    RefreshCw: 'M23 4v6h-6M1 20v-6h6M20.49 15a9 9 0 11-2.12-9.36L23 10',
    Eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
    EyeOff:
      'M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22',
    Menu: 'M3 12h18M3 6h18M3 18h18',
    MoreVertical:
      'M12 12a2 2 0 100-4 2 2 0 000 4zm0 6a2 2 0 100-4 2 2 0 000 4zm0-12a2 2 0 100-4 2 2 0 000 4z',
    AlertCircle:
      'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm-1-15v6h2V7h-2zm0 8v2h2v-2h-2z',
    Info: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm-1-15v2h2V7h-2zm0 4v8h2v-8h-2z',
    Warning:
      'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zM8 10l4 4 4-4',
    Heart:
      'M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z',
    Star: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
    User: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z',
    Mail: 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6',
    Lock: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9zm7 3a2 2 0 100 4 2 2 0 000-4z',
    Unlock:
      'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9zm7 3a2 2 0 100 4 2 2 0 000-4z',
    Calendar:
      'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z',
    Clock:
      'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm-1-10V7h2v5l4 2-1 2-5-3z',
    Filter: 'M22 3H2l8 9.46V19l4 2v-8.54L22 3z',
    SortAsc: 'M3 6h18M3 12h18M3 18h18',
    Globe:
      'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0zm-9-5a5 5 0 100 10 5 5 0 000-10z',
    Phone:
      'M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z',
    Link: 'M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71',
    ExternalLink:
      'M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3',
    ArrowRight: 'M5 12h14M12 5l7 7-7 7',
    ArrowLeft: 'M19 12H5M12 19l-7-7 7-7',
    ArrowUp: 'M12 19V5M5 12l7-7 7 7',
    ArrowDown: 'M12 5v14M19 12l-7 7-7-7',
    LogOut: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
    LogIn: 'M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3',
    Home: 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z',
    Folder:
      'M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z',
    File: 'M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z',
    Image:
      'M21 19V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2zM11 5l6 6-6 6-6-6 6-6z',
    Video:
      'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z',
    Music: 'M9 18V5l12-2v13M9 9l12-2',
    Mic: 'M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3zM6 12a6 6 0 0012 0M6 12v4a6 6 0 0012 0v-4',
    Volume:
      'M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14',
    Sun: 'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z',
    Moon: 'M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z',
    Zap: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
    Bluetooth: 'M7.5 8.5l9 5-9 5V8.5zm2-4v18',
    Wifi: 'M5 12.55a11 11 0 0114.08 0M1.42 9a16 16 0 0121.16 0M8.53 16.11a6 6 0 016.95 0M12 20h.01',
    Battery:
      'M17 6H5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2v-3l2 1v-6l-2 1V8a2 2 0 00-2-2z',
    Cpu: 'M16 5h.01M7 5h.01M7 19h.01M16 19h.01M5 5h14M5 9h14M5 13h14M5 17h14M5 21h14M5 3h14M3 5v14M7 3v18M11 3v18M15 3v18M19 3v18M21 5v14',
  };

  // 创建 lucide 图标的 React 组件代码
  const iconComponents =
    icons.length > 0
      ? `
    // Lucide 图标组件
    ${icons
      .map((iconName) => {
        const pathData = iconPaths[iconName] || 'M12 2L2 22h20L12 2z'; // 默认三角形
        return `const ${iconName} = ({ size = 24, className = '', strokeWidth = 2, ...props }) => {
      return React.createElement('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        className: 'lucide lucide-${iconName.toLowerCase()} ' + className,
        ...props
      }, React.createElement('path', { d: '${pathData}' }));
    };`;
      })
      .join('\n    ')}
  `
      : '';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <!-- React 核心库 -->
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>

  <!-- Babel Standalone (JSX 转译) -->
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>

  <!-- TailwindCSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>

  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      height: 100%;
      overflow: auto;
    }
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: transparent;
    }
    #root {
      width: 100%;
      height: 100%;
      min-height: 100%;
    }
  </style>
</head>
<body>
  <div id="root"></div>

  <script type="text/babel">
    // 解构 React hooks
    const { useState, useEffect, useRef, useMemo, useCallback } = React;

    // 劫持 console
    const consoleMethods = ['log', 'info', 'warn', 'error'];
    const originalConsole = {};
    consoleMethods.forEach(method => {
      originalConsole[method] = console[method];
    });

    // 发送控制台消息到父窗口
    function sendConsoleMessage(level, args) {
      const formattedArgs = args.map(arg => {
        if (typeof arg === 'object') {
          try {
            return JSON.stringify(arg, null, 2);
          } catch (e) {
            return String(arg);
          }
        }
        return String(arg);
      });

      window.parent.postMessage({
        type: 'canvas:console',
        level,
        message: formattedArgs.join(' ')
      }, '*');
    }

    consoleMethods.forEach(level => {
      console[level] = (...args) => {
        originalConsole[level](...args);
        sendConsoleMessage(level, args);
      };
    });

    // 错误捕获
    window.onerror = (msg, url, line, col, error) => {
      window.parent.postMessage({
        type: 'canvas:error',
        error: String(msg),
        stack: error?.stack || '',
        line: line,
        col: col
      }, '*');
      return true;
    };

    // Promise rejection 捕获
    window.onunhandledrejection = (event) => {
      window.parent.postMessage({
        type: 'canvas:error',
        error: String(event.reason?.message || event.reason),
        stack: event.reason?.stack || ''
      }, '*');
    };

    // 图标组件
    ${iconComponents}

    // 用户代码处理
    try {
      // 原始用户代码
      const originalCode = ${JSON.stringify(code)};

      // 替换 export default 为 window.UserComponent
      const userCode = originalCode.replace(/export default/g, 'window.UserComponent =');

      // 检查是否有 UserComponent 被定义
      if (!userCode.includes('window.UserComponent')) {
        throw new Error('代码必须包含 "export default" 语句');
      }

      // 使用 Babel 转译代码
      const transformedCode = Babel.transform(userCode, {
        presets: ['react'],
        filename: 'user-component.jsx'
      }).code;

      // 执行转译后的代码
      eval(transformedCode);

      // 检查 UserComponent 是否成功定义
      if (typeof window.UserComponent !== 'function') {
        throw new Error('UserComponent 未能正确定义');
      }

      // 包装组件，在渲染完成后通知父窗口
      const WrappedComponent = () => {
        useEffect(() => {
          // 延迟发送 ready 消息，确保组件已完全渲染
          setTimeout(() => {
            window.parent.postMessage({ type: 'canvas:ready' }, '*');
          }, 100);
        }, []);

        return React.createElement(window.UserComponent);
      };

      // 渲染逻辑
      const root = ReactDOM.createRoot(document.getElementById('root'));
      root.render(React.createElement(WrappedComponent));
    } catch (error) {
      // 代码执行出错，发送错误消息到父窗口
      window.parent.postMessage({
        type: 'canvas:error',
        error: String(error.message || error),
        stack: error?.stack || ''
      }, '*');
    }
  </script>
</body>
</html>`;
}

/**
 * 提取 lucide-react 导入并清理代码
 */
function sanitizeCode(code: string): { sanitized: string; icons: string[] } {
  const icons: string[] = [];

  // 保留原始代码，不去除空白
  let sanitized = code;

  // 提取 lucide-react 导入的图标名称
  const lucideImportMatch = sanitized.match(
    /import\s*\{([^}]+)\}\s+from\s+['"]lucide-react['"];?/
  );
  if (lucideImportMatch) {
    const importedIcons = lucideImportMatch[1]
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    icons.push(...importedIcons);
  }

  // 移除 import React 语句
  sanitized = sanitized.replace(
    /import\s+React\s*,?\s*\{[^}]*\}\s+from\s+['"]react['"];\s*/g,
    ''
  );
  // 移除其他 lucide-react import
  sanitized = sanitized.replace(
    /import\s*\{[^}]*\}\s+from\s+['"]lucide-react['"];\s*/g,
    ''
  );

  return { sanitized, icons };
}

export function CodePreviewPanel({
  code,
  artifact,
  activeTab,
  consoleOutput,
  executionError,
  onStatusChange,
  onConsoleOutput,
  onError,
}: CodePreviewPanelProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [isReady, setIsReady] = useState(false);

  // 监听来自 iframe 的消息
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // 安全检查：实际项目中应该验证 event.origin
      const data = event.data;

      if (data.type === 'canvas:ready') {
        // 清除超时定时器
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        setIsReady(true);
        onStatusChange('ready');
      } else if (data.type === 'canvas:console') {
        const newLogs = [...consoleOutput, `[${data.level}] ${data.message}`];
        onConsoleOutput(newLogs.slice(-50)); // 保留最近 50 条
      } else if (data.type === 'canvas:error') {
        onStatusChange('error');
        onError(data.error);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [consoleOutput, onStatusChange, onConsoleOutput, onError]);

  // 更新 iframe 内容
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    // 如果还在流式传输中，不执行代码
    if (artifact.isStreaming) {
      onStatusChange('streaming');
      return;
    }

    // 检查代码是否包含 export default（避免执行不完整的代码）
    if (!code.includes('export default')) {
      onStatusChange('streaming');
      return;
    }

    // 清除之前的超时
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    setIsReady(false);
    onStatusChange('executing');

    const { sanitized: sanitizedCode, icons } = sanitizeCode(code);
    const html = generateIframeHTML(sanitizedCode, icons);

    iframe.srcdoc = html;

    // 超时检测
    timeoutRef.current = setTimeout(() => {
      onStatusChange('error');
      onError('代码执行超时（5秒），可能存在无限循环或语法错误');
    }, 5000);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [code, reloadKey, artifact.id, artifact.isStreaming, onStatusChange, onError]); // eslint-disable-line react-hooks/exhaustive-deps

  // 处理重新加载
  const handleReload = useCallback(() => {
    setReloadKey((prev) => prev + 1);
    onConsoleOutput([]);
    onError('');
  }, [onConsoleOutput, onError]);

  // 获取控制台日志样式类名
  const getLogClassName = (log: string): string => {
    let classes = '';
    if (log.startsWith('[error]')) classes += 'text-red-300 ';
    if (log.startsWith('[warn]')) classes += 'text-yellow-300 ';
    if (log.startsWith('[info]')) classes += 'text-blue-300 ';
    if (log.startsWith('[log]')) classes += 'text-slate-400 ';
    return classes;
  };

  // 渲染预览内容
  const renderContent = () => {
    if (activeTab === 'preview') {
      return (
        <div className='flex-1 relative bg-[#0F172A]'>
          <iframe
            key={`${artifact.id}-${reloadKey}`}
            ref={iframeRef}
            sandbox='allow-scripts allow-same-origin allow-modals'
            className='w-full h-full border-0 block'
            title='Canvas Preview'
          />
          {/* 加载状态 */}
          {!isReady && (
            <div className='absolute inset-0 flex items-center justify-center bg-[#0F172A]/80 backdrop-blur-sm'>
              <div className='flex flex-col items-center gap-2'>
                <div className='w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin' />
                <span className='text-sm text-slate-400'>正在渲染...</span>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (activeTab === 'console') {
      return (
        <div className='flex-1 bg-[#0F172A] p-4 overflow-auto font-mono text-sm'>
          {consoleOutput.length === 0 ? (
            <div className='text-slate-500 text-center py-8'>
              暂无控制台输出
            </div>
          ) : (
            <div className='space-y-1'>
              {consoleOutput.map((log, index) => (
                <div key={index} className={getLogClassName(log)}>
                  {log}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (activeTab === 'error') {
      return (
        <div className='flex-1 bg-red-950/30 p-4 overflow-auto'>
          <div className='flex items-start gap-3'>
            <div className='p-2 bg-red-500/20 rounded-lg border border-red-500/30'>
              <AlertCircle className='w-5 h-5 text-red-300' />
            </div>
            <div className='flex-1'>
              <h3 className='font-semibold text-red-300 mb-2'>执行错误</h3>
              <pre className='text-sm text-red-200 whitespace-pre-wrap font-mono'>
                {executionError}
              </pre>
              <button
                onClick={handleReload}
                className='mt-4 px-4 py-2 bg-red-600/30 text-red-200 border border-red-500/30 rounded-lg hover:bg-red-600/40 transition-colors text-sm'
              >
                重新加载
              </button>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className='flex-1 flex flex-col overflow-hidden h-full'>
      {renderContent()}
    </div>
  );
}
