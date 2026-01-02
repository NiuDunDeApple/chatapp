/**
 * Artifact 独立预览页面 - 服务端组件
 *
 * 访问路径: /artifact/:id
 * 用于独立分享和预览 Canvas Artifact
 *
 * 分层架构：
 * - 路由层: 当前文件
 * - Service 层: artifactService
 * - 数据层: app/database/artifacts.ts
 */

import { artifactService } from '../../services/artifact.service';
import { ArtifactView } from './ArtifactView';
import { ArtifactNotFound } from './ArtifactNotFound';

export default async function ArtifactPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // 服务端获取 artifact 数据（通过 Service 层）
  const { id } = await params;
  const artifact = await artifactService.getArtifact({ id });

  if (!artifact) {
    return <ArtifactNotFound artifactId={id} />;
  }

  return <ArtifactView artifact={artifactService.rowToResponse(artifact)} />;
}

// 生成静态页面（可选）
export const dynamic = 'force-dynamic';
