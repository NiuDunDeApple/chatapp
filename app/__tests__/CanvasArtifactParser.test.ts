import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CanvasArtifactParser, getCanvasParser } from '../canvas/CanvasArtifactParser';

describe('CanvasArtifactParser', () => {
  let parser: CanvasArtifactParser;

  beforeEach(() => {
    parser = new CanvasArtifactParser();
  });

  describe('基础解析功能', () => {
    it('应该能够解析完整的 artifact', () => {
      const callbacks = {
        onArtifactStart: vi.fn(),
        onCodeUpdate: vi.fn(),
        onCodeComplete: vi.fn(),
        onArtifactComplete: vi.fn(),
      };
      parser.setCallbacks(callbacks);

      const content = `<canvasArtifact id="test-1" type="react" title="测试组件">
<canvasCode language="jsx">
const App = () => <div>Hello</div>;
</canvasCode>
</canvasArtifact>`;

      parser.parse('msg-1', content);

      expect(callbacks.onArtifactStart).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'test-1',
          type: 'react',
          title: '测试组件',
          messageId: 'msg-1',
        })
      );

      expect(callbacks.onArtifactComplete).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'test-1',
          type: 'react',
          title: '测试组件',
          messageId: 'msg-1',
        })
      );
    });

    it('应该支持 component 类型', () => {
      const callbacks = {
        onArtifactStart: vi.fn(),
        onArtifactComplete: vi.fn(),
      };
      parser.setCallbacks(callbacks);

      const content = `<canvasArtifact id="comp-1" type="component" title="组件">
<canvasCode language="jsx">
export default () => <div>Component</div>;
</canvasCode>
</canvasArtifact>`;

      parser.parse('msg-2', content);

      expect(callbacks.onArtifactStart).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'component',
        })
      );
    });

    it('应该拒绝无效的 type', () => {
      const callbacks = {
        onError: vi.fn(),
      };
      parser.setCallbacks(callbacks);

      const content = `<canvasArtifact id="test" type="invalid" title="测试">
</canvasArtifact>`;

      parser.parse('msg-3', content);

      expect(callbacks.onError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Invalid type'),
        })
      );
    });

    it('应该拒绝缺少必需属性的标签', () => {
      const callbacks = {
        onError: vi.fn(),
      };
      parser.setCallbacks(callbacks);

      const content = `<canvasArtifact id="test">
</canvasArtifact>`;

      parser.parse('msg-4', content);

      expect(callbacks.onError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Missing required attributes'),
        })
      );
    });
  });

  describe('流式解析', () => {
    it('应该支持分块输入', () => {
      const callbacks = {
        onArtifactStart: vi.fn(),
        onCodeUpdate: vi.fn(),
        onArtifactComplete: vi.fn(),
      };
      parser.setCallbacks(callbacks);

      // 第一块
      parser.parse('msg-5', '<canvasArtifact id="stream-1" ');
      expect(callbacks.onArtifactStart).not.toHaveBeenCalled();

      // 第二块
      parser.parse('msg-5', 'type="react" title="流式测试">');
      expect(callbacks.onArtifactStart).toHaveBeenCalled();

      // 第三块 - 代码开始
      parser.parse('msg-5', '<canvasCode language="jsx">');
      
      // 第四块 - 代码内容
      parser.parse('msg-5', 'const App = ');
      expect(callbacks.onCodeUpdate).toHaveBeenCalled();

      // 第五块 - 更多代码
      parser.parse('msg-5', '() => <div>Hello</div>;');
      
      // 第六块 - 代码结束
      parser.parse('msg-5', '</canvasCode>');

      // 第七块 - artifact 结束
      parser.parse('msg-5', '</canvasArtifact>');
      expect(callbacks.onArtifactComplete).toHaveBeenCalled();
    });

    it('应该实时触发代码更新回调', () => {
      const callbacks = {
        onCodeUpdate: vi.fn(),
      };
      parser.setCallbacks(callbacks);

      parser.parse('msg-6', '<canvasArtifact id="test" type="react" title="Test">');
      parser.parse('msg-6', '<canvasCode language="jsx">');
      parser.parse('msg-6', 'const x = 1;');
      
      expect(callbacks.onCodeUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          messageId: 'msg-6',
          artifactId: 'test',
          language: 'jsx',
          content: expect.stringContaining('const x = 1;'),
        })
      );
    });
  });

  describe('状态管理', () => {
    it('应该能够重置消息状态', () => {
      const callbacks = {
        onArtifactStart: vi.fn(),
      };
      parser.setCallbacks(callbacks);

      parser.parse('msg-7', '<canvasArtifact id="test" type="react" title="Test">');
      expect(callbacks.onArtifactStart).toHaveBeenCalledTimes(1);

      parser.resetState('msg-7');

      // 重置后重新解析应该再次触发回调
      parser.parse('msg-7', '<canvasArtifact id="test" type="react" title="Test">');
      expect(callbacks.onArtifactStart).toHaveBeenCalledTimes(2);
    });

    it('应该能够获取正在解析的 artifact', () => {
      parser.parse('msg-8', '<canvasArtifact id="pending" type="react" title="待处理">');
      
      const pending = parser.getPendingArtifact('msg-8');
      expect(pending).toEqual({
        id: 'pending',
        type: 'react',
        title: '待处理',
      });
    });

    it('应该在 artifact 完成后返回 null', () => {
      parser.parse('msg-9', `<canvasArtifact id="done" type="react" title="完成">
<canvasCode language="jsx">code</canvasCode>
</canvasArtifact>`);
      
      const pending = parser.getPendingArtifact('msg-9');
      expect(pending).toBeNull();
    });

    it('应该能够清理所有状态', () => {
      parser.parse('msg-10', '<canvasArtifact id="test" type="react" title="Test">');
      parser.parse('msg-11', '<canvasArtifact id="test2" type="react" title="Test2">');
      
      parser.clear();
      
      expect(parser.getPendingArtifact('msg-10')).toBeNull();
      expect(parser.getPendingArtifact('msg-11')).toBeNull();
    });
  });

  describe('XML 转义处理', () => {
    it('应该正确反转义代码内容', () => {
      const callbacks = {
        onCodeComplete: vi.fn(),
      };
      parser.setCallbacks(callbacks);

      const content = `<canvasArtifact id="escape" type="react" title="转义测试">
<canvasCode language="jsx">
const check = x &lt; 10 &amp;&amp; x &gt; 0;
</canvasCode>
</canvasArtifact>`;

      parser.parse('msg-12', content);

      expect(callbacks.onCodeComplete).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.stringContaining('x < 10 && x > 0'),
        })
      );
    });
  });

  describe('多个 artifact', () => {
    it('应该能够解析多个独立的 artifact', () => {
      const callbacks = {
        onArtifactComplete: vi.fn(),
      };
      parser.setCallbacks(callbacks);

      const content1 = `<canvasArtifact id="first" type="react" title="第一个">
<canvasCode language="jsx">const First = () => <div>1</div>;</canvasCode>
</canvasArtifact>`;

      const content2 = `<canvasArtifact id="second" type="react" title="第二个">
<canvasCode language="jsx">const Second = () => <div>2</div>;</canvasCode>
</canvasArtifact>`;

      parser.parse('msg-14', content1);
      parser.parse('msg-15', content2);

      expect(callbacks.onArtifactComplete).toHaveBeenCalledTimes(2);
    });
  });

  describe('单例模式', () => {
    it('getCanvasParser 应该返回相同的实例', () => {
      const parser1 = getCanvasParser();
      const parser2 = getCanvasParser();
      expect(parser1).toBe(parser2);
    });
  });
});
