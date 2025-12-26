/**
 * Artifact 未找到页面
 *
 * 当 artifact 不存在时显示（可能正在保存中）
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, RefreshCw, ArrowLeft, Loader2 } from 'lucide-react';

interface ArtifactNotFoundProps {
  artifactId: string;
}

export function ArtifactNotFound({ artifactId }: ArtifactNotFoundProps) {
  const router = useRouter();
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // 自动重试（最多 5 次，间隔 1 秒）
  useEffect(() => {
    if (retryCount >= 5) return;

    const timer = setTimeout(() => {
      setIsRetrying(true);
      fetch(`/api/artifacts/${artifactId}`)
        .then(res => {
          if (res.ok) {
            router.refresh();
          } else {
            setRetryCount(prev => prev + 1);
          }
        })
        .finally(() => {
          setIsRetrying(false);
        });
    }, 1000);

    return () => clearTimeout(timer);
  }, [retryCount, artifactId, router]);

  const handleManualRetry = () => {
    setRetryCount(0);
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-slate-200 p-8">
        <div className="flex flex-col items-center text-center">
          {/* 图标 */}
          <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center mb-4">
            {retryCount < 5 && isRetrying ? (
              <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
            ) : (
              <AlertCircle className="w-8 h-8 text-amber-500" />
            )}
          </div>

          {/* 标题 */}
          <h1 className="text-xl font-semibold text-slate-800 mb-2">
            {retryCount < 5 ? '正在加载 Artifact...' : 'Artifact 未找到'}
          </h1>

          {/* 描述 */}
          <p className="text-slate-600 mb-6">
            {retryCount < 5
              ? 'Artifact 可能正在保存中，请稍候...'
              : '该 Artifact 不存在或已被删除。'}
          </p>

          {/* 操作按钮 */}
          <div className="flex flex-col gap-2 w-full">
            {retryCount < 5 ? (
              <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                自动重试中... ({retryCount + 1}/5)
              </div>
            ) : (
              <>
                <button
                  onClick={handleManualRetry}
                  className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <RefreshCw className="w-4 h-4" />
                  重新加载
                </button>
                <button
                  onClick={() => router.push('/')}
                  className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors font-medium"
                >
                  <ArrowLeft className="w-4 h-4" />
                  返回首页
                </button>
              </>
            )}
          </div>

          {/* 调试信息 */}
          <div className="mt-6 pt-4 border-t border-slate-100 w-full">
            <p className="text-xs text-slate-400">
              Artifact ID: <code className="bg-slate-100 px-1.5 py-0.5 rounded">{artifactId}</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
