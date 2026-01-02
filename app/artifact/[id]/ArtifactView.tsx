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
  codeContent: string;
  codeLanguage: string;
  type: string;
  createdAt: string;
  updatedAt: string;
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

    // 创建 lucide 图标的 React 组件代码（直接使用 lucide UMD）
    const iconComponents =
      icons.length > 0
        ? `
    // Lucide 图标组件
    ${icons
      .map((iconName) => {
        return `const ${iconName} = ({ size = 24, color = 'currentColor', strokeWidth = 2, className = '', ...props }) => {
      const iconDef = window.lucide?.icons?.['${iconName}'] || null;
      if (!iconDef) {
        throw new Error('Lucide icon not found: ${iconName}');
      }
      const svgNode = window.lucide.createElement(iconDef, {
        width: size,
        height: size,
        stroke: color,
        'stroke-width': strokeWidth,
        class: 'lucide lucide-${iconName.toLowerCase()} ' + className
      });
      const svg = svgNode.outerHTML;
      return React.createElement('span', {
        ...props,
        className: className,
        dangerouslySetInnerHTML: { __html: svg }
      });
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
  <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>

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
      iframeRef.current.srcdoc = generateIframeHTML(artifact.codeContent, artifact.title);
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
