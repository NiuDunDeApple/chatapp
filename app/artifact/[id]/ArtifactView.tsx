/**
 * Artifact 视图组件 - 客户端组件
 *
 * 处理交互功能：iframe 预览、复制、下载等
 */

'use client';

import { useEffect, useRef } from 'react';

interface ArtifactRecord {
  id: string;
  title: string;
  code_content: string;
  code_language: string;
  type: string;
  created_at: string;
  updated_at: string;
}

interface ArtifactViewProps {
  artifact: ArtifactRecord;
}

export function ArtifactView({ artifact }: ArtifactViewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // 生成 iframe HTML
  const generateIframeHTML = (code: string, title: string): string => {
    // 提取 lucide 图标
    const icons: string[] = [];
    let cleanCode = code.trim();

    const lucideImportMatch = cleanCode.match(
      /import\s*\{([^}]+)\}\s+from\s+['"]lucide-react['"];?/
    );
    if (lucideImportMatch) {
      const importedIcons = lucideImportMatch[1]
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      icons.push(...importedIcons);
    }

    // 清理代码
    cleanCode = cleanCode
      .replace(/import\s+React\s*,?\s*\{[^}]*\}\s+from\s+['"]react['"];\s*/g, '')
      .replace(/import\s*\{[^}]*\}\s+from\s+['"]lucide-react['"];\s*/g, '')
      .trim();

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
      FileCode: 'M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9zM13 2v7h7M10 13l-2 2 2 2M14 13l2 2-2 2',
      Heart:
        'M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z',
      Star: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
      User: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z',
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
  <title>${title}</title>

  <!-- React 核心库 -->
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>

  <!-- Babel Standalone (JSX 转译) -->
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>

  <!-- TailwindCSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>

  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { height: 100%; overflow: auto; }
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

  <script>
    const { useState, useEffect, useRef, useMemo, useCallback } = React;
${iconComponents}
    // 用户代码处理
    try {
      const originalCode = ${JSON.stringify(cleanCode)};
      const userCode = originalCode.replace(/export default/g, 'window.UserComponent =');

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

      // 渲染用户组件
      const root = ReactDOM.createRoot(document.getElementById('root'));
      root.render(React.createElement(window.UserComponent));
    } catch (error) {
      console.error('组件渲染错误:', error);
      document.getElementById('root').innerHTML = '<div style="padding:20px;color:red;">渲染错误: ' + error.message + '</div>';
    }
  </script>
</body>
</html>`;
  };

  // 更新 iframe 内容
  useEffect(() => {
    if (iframeRef.current) {
      iframeRef.current.srcdoc = generateIframeHTML(artifact.code_content, artifact.title);
    }
  }, [artifact]);

  return (
    <div className="w-screen h-screen overflow-hidden">
      <iframe
        ref={iframeRef}
        className="w-full h-full border-0"
        sandbox="allow-scripts allow-same-origin allow-modals"
        title={artifact.title}
      />
    </div>
  );
}
