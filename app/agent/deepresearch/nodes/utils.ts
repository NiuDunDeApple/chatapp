import { MessageContent } from '@langchain/core/messages';

export function messageContentToString(content: MessageContent): string {
  if (typeof content === 'string') {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((item) =>
        typeof item === 'string'
          ? item
          : 'text' in item
          ? item.text
          : JSON.stringify(item)
      )
      .join('');
  }
  return JSON.stringify(content);
}

export function stripJsonFences(content: string): string {
  return content.replace(/```json\s*/i, '').replace(/```\s*$/i, '').trim();
}
