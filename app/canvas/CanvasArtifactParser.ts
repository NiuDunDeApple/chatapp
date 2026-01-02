/**
 * Canvas Artifact XML 流式解析器
 *
 * 负责实时解析 AI 输出的文本流，提取 <canvasArtifact> 标签
 *
 * 核心策略：
 * 1. 保留原始标签，不进行替换
 * 2. 通过回调函数触发状态更新
 * 3. 支持流式处理，标签可能跨多个 chunk 被分割
 */

import type {
  ParserState,
  ParserCallbacks,
  CanvasArtifact,
  CanvasType,
  CanvasLanguage,
} from './canvas-types';
import {
  ARTIFACT_TAG_OPEN,
  ARTIFACT_TAG_CLOSE,
  CODE_TAG_OPEN,
  CODE_TAG_CLOSE,
  CONFIG_TAG_OPEN,
  CONFIG_TAG_CLOSE,
  parseAttributes,
  unescapeXML,
} from './canvas-parser-constants';

/**
 * Canvas Artifact 解析器类
 */
export class CanvasArtifactParser {
  private state: Map<string, ParserState>;
  private callbacks: ParserCallbacks;

  constructor() {
    console.log('[CanvasParser] 🏗️ 构造函数执行');
    this.state = new Map();
    this.callbacks = {};
  }

  /**
   * 设置解析器回调
   */
  public setCallbacks(callbacks: ParserCallbacks): void {
    console.log('[CanvasParser] 🔧 设置回调函数:', {
      hasOnArtifactStart: !!callbacks.onArtifactStart,
      hasOnCodeUpdate: !!callbacks.onCodeUpdate,
      hasOnArtifactComplete: !!callbacks.onArtifactComplete,
    });
    this.callbacks = callbacks;
  }

  /**
   * 获取或初始化消息的解析状态
   */
  private getState(messageId: string): ParserState {
    if (!this.state.has(messageId)) {
      this.state.set(messageId, {
        position: 0,
        insideArtifact: false,
        insideCode: false,
        insideConfig: false,
        currentArtifact: null,
        currentCode: null,
        currentConfig: null,
        fullContent: '',
        messageId,
      });
    }
    return this.state.get(messageId)!;
  }

  /**
   * 重置消息的解析状态
   */
  public resetState(messageId: string): void {
    this.state.delete(messageId);
  }

  /**
   * 查找标签结束位置
   */
  private findTagEnd(content: string, startPos: number): number {
    for (let i = startPos; i < content.length; i++) {
      if (content[i] === '>') {
        return i;
      }
    }
    return -1;
  }

  /**
   * 解析 canvasArtifact 开始标签
   */
  private parseArtifactStart(
    content: string,
    startPos: number
  ): { success: boolean; endPos: number; attributes?: Record<string, string> } {
    const tagStart = content.indexOf(ARTIFACT_TAG_OPEN, startPos);
    console.log('[CanvasParser] 🔍 parseArtifactStart:', {
      startPos,
      tagStart,
      contentLength: content.length,
      contentPreview: content.slice(startPos, startPos + 100),
      lookingFor: ARTIFACT_TAG_OPEN,
    });
    if (tagStart === -1) {
      return { success: false, endPos: startPos };
    }

    const tagEnd = this.findTagEnd(content, tagStart + ARTIFACT_TAG_OPEN.length);
    if (tagEnd === -1) {
      // 标签不完整，等待更多数据
      return { success: false, endPos: tagStart };
    }

    // 提取属性部分
    const attrString = content.slice(tagStart + ARTIFACT_TAG_OPEN.length, tagEnd);
    const attributes = parseAttributes(attrString);

    // 验证必需属性
    if (!attributes.id || !attributes.type || !attributes.title) {
      this.callbacks.onError?.({
        message: 'Missing required attributes (id, type, or title)',
        position: tagStart,
        context: content.slice(tagStart, tagEnd + 1),
      });
      return { success: false, endPos: tagEnd + 1 };
    }

    // 验证 type 必须是 "react" 或 "component"
    if (attributes.type !== 'react' && attributes.type !== 'component') {
      this.callbacks.onError?.({
        message: `Invalid type: "${attributes.type}". Only "react" and "component" are supported.`,
        position: tagStart,
        context: content.slice(tagStart, tagEnd + 1),
      });
      return { success: false, endPos: tagEnd + 1 };
    }

    return { success: true, endPos: tagEnd + 1, attributes };
  }

  /**
   * 解析 canvasCode 开始标签
   */
  private parseCodeStart(
    content: string,
    startPos: number
  ): { success: boolean; endPos: number; language: CanvasLanguage } {
    const tagStart = content.indexOf(CODE_TAG_OPEN, startPos);
    if (tagStart === -1) {
      return { success: false, endPos: startPos, language: 'jsx' };
    }

    const tagEnd = this.findTagEnd(content, tagStart + CODE_TAG_OPEN.length);
    if (tagEnd === -1) {
      return { success: false, endPos: tagStart, language: 'jsx' };
    }

    // 提取 language 属性
    const attrString = content.slice(tagStart + CODE_TAG_OPEN.length, tagEnd);
    const attributes = parseAttributes(attrString);

    // 默认使用 jsx
    const language = (attributes.language || 'jsx') as CanvasLanguage;

    return { success: true, endPos: tagEnd + 1, language };
  }

  /**
   * 主解析方法
   *
   * @param messageId - 消息 ID
   * @param newContent - 新增的文本内容
   * @returns 原始文本（保留标签，不替换）
   */
  public parse(messageId: string, newContent: string): string {
    console.log('[CanvasParser] 📥 接收新内容:', {
      messageId,
      contentLength: newContent.length,
      preview: newContent.slice(0, 50),
    });

    const state = this.getState(messageId);
    state.fullContent += newContent;

    const content = state.fullContent;
    let pos = state.position;

    while (pos < content.length) {
      // 状态 1: 不在 artifact 内，查找开始标签
      if (!state.insideArtifact) {
        const result = this.parseArtifactStart(content, pos);
        if (!result.success) {
          // 没找到或标签不完整，更新位置
          pos = result.endPos > pos ? result.endPos : content.length;
          if (result.endPos === pos && result.endPos < content.length) {
            // 可能是正在流式传输标签开头
            pos = content.length;
          }
          break;
        }

        // 找到完整的开始标签
        const { id, type, title } = result.attributes!;
        state.currentArtifact = { id, type: type as CanvasType, title };
        state.insideArtifact = true;
        pos = result.endPos;

        console.log('[CanvasParser] 🎨 检测到 Artifact 开始标签:', { id, type, title });
        console.log('[CanvasParser] 🔍 准备触发 onArtifactStart，回调存在:', !!this.callbacks.onArtifactStart);
        this.callbacks.onArtifactStart?.({
          id,
          type: type as CanvasType,
          title,
          messageId,
        });
        continue;
      }

      // 状态 2: 在 artifact 内，查找 code 或 config 标签
      if (state.insideArtifact && !state.insideCode && !state.insideConfig) {
        // 优先检查 canvasCode
        const codeResult = this.parseCodeStart(content, pos);
        if (codeResult.success) {
          console.log('[CanvasParser] 📝 检测到 Code 开始标签:', { language: codeResult.language });
          state.currentCode = {
            language: codeResult.language || 'jsx',
            content: '',
            startPosition: codeResult.endPos,
          };
          state.insideCode = true;
          pos = codeResult.endPos;
          continue;
        }

        // 检查 canvasConfig（可选）
        const configStart = content.indexOf(CONFIG_TAG_OPEN, pos);
        if (configStart !== -1 && configStart < content.indexOf(ARTIFACT_TAG_CLOSE, pos)) {
          state.currentConfig = { content: '' };
          state.insideConfig = true;
          pos = configStart + CONFIG_TAG_OPEN.length;
          continue;
        }

        // 检查 artifact 结束标签
        const artifactEnd = content.indexOf(ARTIFACT_TAG_CLOSE, pos);
        if (artifactEnd !== -1) {
          // Artifact 结束，但没有 code
          this.completeArtifact(messageId, state);
          pos = artifactEnd + ARTIFACT_TAG_CLOSE.length;
          continue;
        }

        // 没有找到任何预期的标签
        pos = content.length;
        break;
      }

      // 状态 3: 在 code 内，累积代码内容
      if (state.insideCode) {
        const codeEnd = content.indexOf(CODE_TAG_CLOSE, pos);
        if (codeEnd === -1) {
          // 还没找到结束标签，累积内容
          if (state.currentCode && state.currentArtifact) {
            const currentContent = content.slice(
              state.currentCode.startPosition,
              content.length
            );
            state.currentCode.content = currentContent;

            console.log('[CanvasParser] 🔄 实时更新代码内容:', {
              artifactId: state.currentArtifact.id,
              contentLength: currentContent.length,
              preview: currentContent.slice(0, 50),
            });

            // 🔥 实时触发代码更新回调
            this.callbacks.onCodeUpdate?.({
              messageId,
              artifactId: state.currentArtifact.id,
              language: state.currentCode.language,
              content: unescapeXML(currentContent),
            });
          }
          pos = content.length;
          break;
        }

        // 找到结束标签
        if (state.currentCode) {
          const codeContent = content.slice(
            state.currentCode.startPosition,
            codeEnd
          );
          state.currentCode.content = unescapeXML(codeContent);

          console.log('[CanvasParser] ✅ Code 标签结束:', {
            contentLength: state.currentCode.content.length,
            preview: state.currentCode.content.slice(0, 50),
          });

          this.callbacks.onCodeComplete?.({
            language: state.currentCode.language,
            content: state.currentCode.content,
          });
        }

        state.insideCode = false;
        pos = codeEnd + CODE_TAG_CLOSE.length;

        // 跳过空白字符，检查后面是否有 artifact 结束标签
        const nextPos = pos + content.slice(pos).search(/\S/);
        const artifactEnd = content.indexOf(ARTIFACT_TAG_CLOSE, nextPos);
        if (artifactEnd !== -1) {
          this.completeArtifact(messageId, state);
          pos = artifactEnd + ARTIFACT_TAG_CLOSE.length;
        }
        continue;
      }

      // 状态 4: 在 config 内，累积配置内容
      if (state.insideConfig) {
        const configEnd = content.indexOf(CONFIG_TAG_CLOSE, pos);
        if (configEnd === -1) {
          if (state.currentConfig) {
            state.currentConfig.content = content.slice(pos, content.length);
          }
          pos = content.length;
          break;
        }

        if (state.currentConfig) {
          state.currentConfig.content = content.slice(pos, configEnd);
        }

        state.insideConfig = false;
        pos = configEnd + CONFIG_TAG_CLOSE.length;

        // 检查 artifact 结束标签
        const artifactEnd = content.indexOf(ARTIFACT_TAG_CLOSE, pos);
        if (artifactEnd !== -1 && artifactEnd === pos) {
          this.completeArtifact(messageId, state);
          pos = artifactEnd + ARTIFACT_TAG_CLOSE.length;
        }
        continue;
      }
    }

    state.position = pos;
    return content; // 返回原始内容，不替换
  }

  /**
   * 完成 artifact 解析
   */
  private completeArtifact(messageId: string, state: ParserState): void {
    if (!state.currentArtifact) {
      return;
    }

    let config: Record<string, unknown> | undefined;
    if (state.currentConfig?.content) {
      try {
        config = JSON.parse(state.currentConfig.content);
      } catch (e) {
        console.error('Failed to parse canvasConfig:', e);
      }
    }

    console.log('[CanvasParser] 🎉 Artifact 解析完成:', {
      id: state.currentArtifact.id,
      type: state.currentArtifact.type,
      title: state.currentArtifact.title,
      codeLength: state.currentCode?.content.length || 0,
    });

    this.callbacks.onArtifactComplete?.({
      id: state.currentArtifact.id,
      type: state.currentArtifact.type,
      title: state.currentArtifact.title,
      code: {
        language: state.currentCode?.language || 'jsx',
        content: state.currentCode?.content || '',
      },
      config,
      messageId,
    });

    // 重置状态
    state.insideArtifact = false;
    state.insideCode = false;
    state.insideConfig = false;
    state.currentArtifact = null;
    state.currentCode = null;
    state.currentConfig = null;
  }

  /**
   * 获取当前正在解析的 artifact（如果有）
   */
  public getPendingArtifact(messageId: string): {
    id: string;
    title: string;
    type: CanvasType;
  } | null {
    const state = this.getState(messageId);
    if (state.currentArtifact && state.insideArtifact) {
      return state.currentArtifact;
    }
    return null;
  }

  /**
   * 清理所有状态
   */
  public clear(): void {
    this.state.clear();
  }
}

/**
 * 单例实例
 */
let parserInstance: CanvasArtifactParser | null = null;

/**
 * 获取解析器单例
 */
export function getCanvasParser(): CanvasArtifactParser {
  if (!parserInstance) {
    console.log('[CanvasParser] 🆕 创建新的解析器单例实例');
    parserInstance = new CanvasArtifactParser();
  } else {
    console.log('[CanvasParser] ♻️ 返回现有的解析器单例实例');
  }
  return parserInstance;
}
