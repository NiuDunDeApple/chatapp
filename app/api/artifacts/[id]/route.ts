/**
 * Single Artifact API 路由
 *
 * GET /api/artifacts/:id - 获取单个 artifact（用于独立页面）
 */

import { NextRequest, NextResponse } from 'next/server';
import { getArtifactById } from '../../../db/artifact-schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    console.log('Fetching artifact:', id);
    const artifact = getArtifactById(id);

    if (!artifact) {
      console.log('Artifact not found:', id);
      return NextResponse.json({ error: 'Artifact not found' }, { status: 404 });
    }

    console.log('Artifact found:', artifact.id, artifact.title);
    return NextResponse.json({ artifact });
  } catch (error) {
    console.error('Error fetching artifact:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
