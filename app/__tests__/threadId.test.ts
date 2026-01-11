import { describe, it, expect } from 'vitest';
import { getOrCreateThreadId } from '../utils/threadId';

describe('threadId', () => {
  describe('getOrCreateThreadId', () => {
    it('应该返回一个字符串', () => {
      const threadId = getOrCreateThreadId();
      expect(typeof threadId).toBe('string');
    });

    it('应该返回有效的 UUID 格式', () => {
      const threadId = getOrCreateThreadId();
      // UUID v4 格式: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(threadId).toMatch(uuidRegex);
    });

    it('每次调用应该生成不同的 ID', () => {
      const id1 = getOrCreateThreadId();
      const id2 = getOrCreateThreadId();
      const id3 = getOrCreateThreadId();
      
      expect(id1).not.toBe(id2);
      expect(id2).not.toBe(id3);
      expect(id1).not.toBe(id3);
    });

    it('应该生成 36 个字符长度的 UUID', () => {
      const threadId = getOrCreateThreadId();
      expect(threadId.length).toBe(36);
    });

    it('UUID 应该包含 4 个连字符', () => {
      const threadId = getOrCreateThreadId();
      const dashes = threadId.split('-');
      expect(dashes.length).toBe(5);
      expect(dashes[0].length).toBe(8);
      expect(dashes[1].length).toBe(4);
      expect(dashes[2].length).toBe(4);
      expect(dashes[3].length).toBe(4);
      expect(dashes[4].length).toBe(12);
    });

    it('生成的 UUID 应该符合 v4 规范（第13位为4）', () => {
      const threadId = getOrCreateThreadId();
      // UUID v4 的第13个字符（索引14，因为有连字符）应该是4
      expect(threadId[14]).toBe('4');
    });

    it('生成的 UUID 应该符合 v4 规范（第17位为8、9、a或b）', () => {
      const threadId = getOrCreateThreadId();
      // UUID v4 的第17个字符（索引19，因为有连字符）应该是8、9、a或b
      expect(['8', '9', 'a', 'b']).toContain(threadId[19].toLowerCase());
    });
  });

  describe('批量生成测试', () => {
    it('批量生成100个UUID都应该是唯一的', () => {
      const ids = new Set<string>();
      for (let i = 0; i < 100; i++) {
        ids.add(getOrCreateThreadId());
      }
      expect(ids.size).toBe(100);
    });

    it('批量生成的UUID都应该是有效格式', () => {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      for (let i = 0; i < 50; i++) {
        const threadId = getOrCreateThreadId();
        expect(threadId).toMatch(uuidRegex);
      }
    });
  });
});
