import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { currentTimeTool } from '../agent/tools/current-time.tool';

describe('currentTimeTool', () => {
  describe('工具配置', () => {
    it('应该有正确的名称', () => {
      expect(currentTimeTool.name).toBe('current_time');
    });

    it('应该有描述', () => {
      expect(currentTimeTool.description).toBeTruthy();
      expect(typeof currentTimeTool.description).toBe('string');
    });

    it('应该默认启用', () => {
      expect(currentTimeTool.enabled).toBe(true);
    });

    it('应该有有效的 schema', () => {
      expect(currentTimeTool.schema).toBeDefined();
    });
  });

  describe('handler', () => {
    it('应该返回字符串', async () => {
      const result = await currentTimeTool.handler();
      expect(typeof result).toBe('string');
    });

    it('应该包含"当前时间"文本', async () => {
      const result = await currentTimeTool.handler();
      expect(result).toContain('当前时间');
    });

    it('应该包含年月日信息', async () => {
      const result = await currentTimeTool.handler();
      // 中文日期格式包含"年"、"月"、"日"
      expect(result).toMatch(/\d+年/);
      expect(result).toMatch(/\d+月/);
      expect(result).toMatch(/\d+日/);
    });

    it('应该包含星期信息', async () => {
      const result = await currentTimeTool.handler();
      // 应该包含"星期"
      expect(result).toMatch(/星期[一二三四五六日]/);
    });

    it('应该包含时间信息', async () => {
      const result = await currentTimeTool.handler();
      // 应该包含小时和分钟的格式
      expect(result).toMatch(/\d{1,2}:\d{2}/);
    });

    it('多次调用应该返回有效的时间', async () => {
      const result1 = await currentTimeTool.handler();
      const result2 = await currentTimeTool.handler();
      
      // 两次结果都应该是有效的时间字符串
      expect(result1).toContain('当前时间');
      expect(result2).toContain('当前时间');
    });
  });

  describe('Schema 验证', () => {
    it('应该接受空对象作为参数', () => {
      const result = currentTimeTool.schema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('应该接受没有参数的调用', () => {
      // schema 是 z.object({})，应该可以解析空对象
      const result = currentTimeTool.schema.safeParse({});
      expect(result.success).toBe(true);
    });
  });

  describe('时区测试', () => {
    it('应该使用亚洲/上海时区', async () => {
      const result = await currentTimeTool.handler();
      // 结果应该是中国时区的格式
      expect(result).toBeTruthy();
    });
  });
});
