/**
 * Artifacts API 路由
 *
 * POST /api/artifacts - 保存 artifact
 * GET /api/artifacts?id=xxx - 获取 artifact
 * GET /api/artifacts?session_id=xxx - 获取 session 的所有 artifacts
 * GET /api/artifacts?recent=20 - 获取最近的 artifacts
 * GET /api/artifacts?list - 列出所有 artifacts（调试用）
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  saveArtifact,
  getArtifactById,
  getArtifactsBySessionId,
  getRecentArtifacts,
} from '../../db/artifact-schema';

// GET - 获取 artifact(s)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');
    const sessionId = searchParams.get('session_id');
    const recent = searchParams.get('recent');
    const list = searchParams.get('list');

    if (id) {
      // 获取单个 artifact
      console.log('Fetching artifact by id:', id);
      const artifact = getArtifactById(id);
      if (!artifact) {
        return NextResponse.json({ error: 'Artifact not found' }, { status: 404 });
      }
      return NextResponse.json({ artifact });
    }

    if (sessionId) {
      // 获取 session 的所有 artifacts
      const artifacts = getArtifactsBySessionId(sessionId);
      return NextResponse.json({ artifacts });
    }

    if (recent) {
      // 获取最近的 artifacts
      const limit = parseInt(recent) || 20;
      const artifacts = getRecentArtifacts(limit);
      return NextResponse.json({ artifacts });
    }

    if (list === '') {
      // 列出所有 artifacts（调试用）
      const artifacts = getRecentArtifacts(100);
      return NextResponse.json({
        count: artifacts.length,
        artifacts: artifacts.map(a => ({ id: a.id, title: a.title, created_at: a.created_at }))
      });
    }

    return NextResponse.json({ error: 'Missing id, session_id, recent or list parameter' }, { status: 400 });
  } catch (error) {
    console.error('Error fetching artifact:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST - 保存 artifact
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const artifact = {
      id: body.id,
      message_id: body.messageId,
      session_id: body.sessionId || null,
      title: body.title,
      type: body.type || 'component',
      code_content: body.codeContent,
      code_language: body.codeLanguage || 'jsx',
      status: body.status || 'ready',
      current_version: body.currentVersion || 1,
      execution_output: body.executionOutput || null,
      execution_error: body.executionError || null,
      execution_console: body.executionConsole || null,
      metadata: body.metadata ? JSON.stringify(body.metadata) : null,
    };

    saveArtifact(artifact);

    return NextResponse.json({ success: true, id: artifact.id });
  } catch (error) {
    console.error('Error saving artifact:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
