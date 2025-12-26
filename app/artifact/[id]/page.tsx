/**
 * Artifact 独立预览页面 - 服务端组件
 *
 * 访问路径: /artifact/:id
 * 用于独立分享和预览 Canvas Artifact
 */

import { getArtifactById } from '../../db/artifact-schema';
import { ArtifactView } from './ArtifactView';
import { ArtifactNotFound } from './ArtifactNotFound';

interface ArtifactRecord {
  id: string;
  title: string;
  code_content: string;
  code_language: string;
  type: string;
  created_at: string;
  updated_at: string;
}

export default async function ArtifactPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // 服务端获取 artifact 数据
  const { id } = await params;
  const artifact = getArtifactById(id) as ArtifactRecord | null;

  if (!artifact) {
    return <ArtifactNotFound artifactId={id} />;
  }

  return <ArtifactView artifact={artifact} />;
}

// 生成静态页面（可选）
export const dynamic = 'force-dynamic';
