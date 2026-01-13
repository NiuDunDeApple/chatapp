'use client';

import React from 'react';
import { Video, Download, Clock, Monitor, Loader2 } from 'lucide-react';

interface VideoCardProps {
  status: 'loading' | 'ready';
  src?: string;
  download?: string;
  duration?: string;
  resolution?: string;
  prompt?: string;
}

export function VideoCard({
  status,
  src,
  download,
  duration,
  resolution,
  prompt,
}: VideoCardProps) {
  if (status === 'loading') {
    return (
      <div className="video-card my-3 p-4 bg-white/5 border border-white/5 rounded-2xl w-full max-w-full overflow-hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 flex-shrink-0 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <div className="flex-1 min-w-0 overflow-hidden">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-slate-100">视频生成中...</h3>
              <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse flex-shrink-0" />
            </div>
            <p className="text-sm text-slate-500 mt-0.5 truncate max-w-full">
              {prompt || '正在生成视频，请稍候（约 2-5 分钟）'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="video-card my-3 bg-white/5 border border-white/5 rounded-2xl overflow-hidden w-full">
      <div className="relative">
        <video
          controls
          preload="metadata"
          className="w-full max-h-[400px] bg-black"
          src={src}
        >
          您的浏览器不支持视频播放
        </video>
      </div>

      <div className="p-3 flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm text-slate-400">
          <div className="flex items-center gap-1.5">
            <Video className="w-4 h-4" />
            <span>视频</span>
          </div>
          {duration && (
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>{duration}s</span>
            </div>
          )}
          {resolution && (
            <div className="flex items-center gap-1.5">
              <Monitor className="w-4 h-4" />
              <span>{resolution}</span>
            </div>
          )}
        </div>

        {download && (
          <a
            href={download}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 rounded-lg transition-colors text-sm"
          >
            <Download className="w-4 h-4" />
            <span>下载</span>
          </a>
        )}
      </div>
    </div>
  );
}

export function VideoCardSkeleton() {
  return (
    <div className="video-card-skeleton my-3 p-4 bg-white/5 rounded-2xl border border-white/5 w-full">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-white/10 animate-pulse" />
        <div className="flex-1">
          <div className="h-4 bg-white/10 rounded animate-pulse w-3/4 mb-2" />
          <div className="h-3 bg-white/10 rounded animate-pulse w-1/2" />
        </div>
      </div>
    </div>
  );
}
