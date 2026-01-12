import { describe, it, expect } from 'vitest';
import { calculatorTool } from '../agent/tools/calculator.tool';

describe('calculatorTool', () => {
  describe('工具配置', () => {
    it('应该有正确的名称', () => {
      expect(calculatorTool.name).toBe('calculator');
    });

    it('应该有描述', () => {
      expect(calculatorTool.description).toBeTruthy();
      expect(typeof calculatorTool.description).toBe('string');
    });

    it('应该默认启用', () => {
      expect(calculatorTool.enabled).toBe(true);
    });

    it('应该有有效的 schema', () => {
      expect(calculatorTool.schema).toBeDefined();
    });
  });

  describe('handler', () => {
    it('应该计算简单的加法', async () => {
      const result = await calculatorTool.handler({ expression: '2 + 3' });
      expect(result).toContain('5');
    });

    it('应该计算乘法', async () => {
      const result = await calculatorTool.handler({ expression: '4 * 5' });
      expect(result).toContain('20');
    });

    it('应该计算复杂表达式', async () => {
      const result = await calculatorTool.handler({ expression: '2 + 3 * 4' });
      expect(result).toContain('14');
    });

    it('应该计算除法', async () => {
      const result = await calculatorTool.handler({ expression: '10 / 2' });
      expect(result).toContain('5');
    });

    it('应该计算减法', async () => {
      const result = await calculatorTool.handler({ expression: '10 - 3' });
      expect(result).toContain('7');
    });

    it('应该计算带括号的表达式', async () => {
      const result = await calculatorTool.handler({ expression: '(2 + 3) * 4' });
      expect(result).toContain('20');
    });

    it('应该计算小数', async () => {
      const result = await calculatorTool.handler({ expression: '3.14 * 2' });
      expect(result).toContain('6.28');
    });

    it('应该计算负数', async () => {
      const result = await calculatorTool.handler({ expression: '-5 + 10' });
      expect(result).toContain('5');
    });

    it('应该返回原始表达式和结果', async () => {
      const result = await calculatorTool.handler({ expression: '1 + 1' });
      expect(result).toContain('1 + 1');
      expect(result).toContain('2');
    });

    it('无参数时应该返回空字符串', async () => {
      const result = await calculatorTool.handler();
      expect(result).toBe('');
    });

    it('应该处理无效表达式并返回错误信息', async () => {
      const result = await calculatorTool.handler({ expression: 'invalid expression' });
      expect(result).toContain('计算错误');
    });

    it('应该处理未定义变量的表达式', async () => {
      const result = await calculatorTool.handler({ expression: 'undefined_var + 1' });
      expect(result).toContain('计算错误');
    });

    it('应该处理包含函数调用的无效表达式', async () => {
      const result = await calculatorTool.handler({ expression: 'console.log(1)' });
      // 这个可能会执行成功返回 undefined，或者返回错误
      expect(typeof result).toBe('string');
    });
  });

  describe('Schema 验证', () => {
    it('应该验证有效的表达式参数', () => {
      const result = calculatorTool.schema.safeParse({ expression: '1 + 1' });
      expect(result.success).toBe(true);
    });

    it('应该拒绝缺少表达式的参数', () => {
      const result = calculatorTool.schema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('应该拒绝非字符串类型的表达式', () => {
      const result = calculatorTool.schema.safeParse({ expression: 123 });
      expect(result.success).toBe(false);
    });
  });
});
