import { useState, useEffect } from 'react';

const STORAGE_KEY = 'selectedTools';

/**
 * 工具选择 Hook
 * - 将选中的工具持久化到 localStorage
 * - 即使切换会话或刷新页面，工具选择也会保留
 * - 跨会话共享工具选择状态
 */
export function useToolSelection() {
  // 初始化为空数组，在客户端挂载后从 localStorage 加载
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // 客户端挂载后从 localStorage 加载
  useEffect(() => {
    if (typeof window !== 'undefined' && !isLoaded) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const parsed = saved ? JSON.parse(saved) : [];
        setSelectedTools(parsed);
      } catch (error) {
        console.error('读取工具选择失败:', error);
        setSelectedTools([]);
      } finally {
        setIsLoaded(true);
      }
    }
  }, [isLoaded]);

  // 当 selectedTools 变化时保存到 localStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && isLoaded) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedTools));
      } catch (error) {
        console.error('保存工具选择失败:', error);
      }
    }
  }, [selectedTools, isLoaded]);

  // 切换工具选择状态
  const toggleTool = (toolId: string) => {
    setSelectedTools((prev) =>
      prev.includes(toolId)
        ? prev.filter((id) => id !== toolId)
        : [...prev, toolId]
    );
  };

  // 清空所有选择
  const clearAllTools = () => {
    setSelectedTools([]);
  };

  return {
    selectedTools,
    setSelectedTools,
    toggleTool,
    clearAllTools,
  };
}
