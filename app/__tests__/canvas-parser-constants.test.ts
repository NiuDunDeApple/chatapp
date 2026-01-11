import { describe, it, expect } from 'vitest';
import {
  parseAttributes,
  unescapeXML,
  escapeXML,
  ARTIFACT_TAG_OPEN,
  ARTIFACT_TAG_CLOSE,
  CODE_TAG_OPEN,
  CODE_TAG_CLOSE,
  CONFIG_TAG_OPEN,
  CONFIG_TAG_CLOSE,
  XML_ESCAPE_MAP,
  REVERSE_ESCAPE_MAP,
} from '../canvas/canvas-parser-constants';

describe('canvas-parser-constants', () => {
  describe('Constants', () => {
    it('should have correct tag constants', () => {
      expect(ARTIFACT_TAG_OPEN).toBe('<canvasArtifact');
      expect(ARTIFACT_TAG_CLOSE).toBe('</canvasArtifact>');
      expect(CODE_TAG_OPEN).toBe('<canvasCode');
      expect(CODE_TAG_CLOSE).toBe('</canvasCode>');
      expect(CONFIG_TAG_OPEN).toBe('<canvasConfig>');
      expect(CONFIG_TAG_CLOSE).toBe('</canvasConfig>');
    });

    it('should have correct XML escape map', () => {
      expect(XML_ESCAPE_MAP['&lt;']).toBe('<');
      expect(XML_ESCAPE_MAP['&gt;']).toBe('>');
      expect(XML_ESCAPE_MAP['&amp;']).toBe('&');
      expect(XML_ESCAPE_MAP['&quot;']).toBe('"');
      expect(XML_ESCAPE_MAP['&#39;']).toBe("'");
      expect(XML_ESCAPE_MAP['&apos;']).toBe("'");
    });

    it('should have correct reverse escape map', () => {
      expect(REVERSE_ESCAPE_MAP['<']).toBe('&lt;');
      expect(REVERSE_ESCAPE_MAP['>']).toBe('&gt;');
      expect(REVERSE_ESCAPE_MAP['&']).toBe('&amp;');
      expect(REVERSE_ESCAPE_MAP['"']).toBe('&quot;');
      expect(REVERSE_ESCAPE_MAP["'"]).toBe('&#39;');
    });
  });

  describe('parseAttributes', () => {
    it('should parse single attribute', () => {
      const result = parseAttributes('id="test-id"');
      expect(result).toEqual({ id: 'test-id' });
    });

    it('should parse multiple attributes', () => {
      const result = parseAttributes('id="counter" type="react" title="计数器"');
      expect(result).toEqual({
        id: 'counter',
        type: 'react',
        title: '计数器',
      });
    });

    it('should parse attributes with single quotes', () => {
      const result = parseAttributes("id='test-id' type='component'");
      expect(result).toEqual({
        id: 'test-id',
        type: 'component',
      });
    });

    it('should handle empty attribute string', () => {
      const result = parseAttributes('');
      expect(result).toEqual({});
    });

    it('should handle whitespace in attribute string', () => {
      const result = parseAttributes('  id="test"   type="react"  ');
      expect(result).toEqual({
        id: 'test',
        type: 'react',
      });
    });

    it('should parse language attribute', () => {
      const result = parseAttributes('language="jsx"');
      expect(result).toEqual({ language: 'jsx' });
    });
  });

  describe('unescapeXML', () => {
    it('should unescape &lt; to <', () => {
      expect(unescapeXML('&lt;div&gt;')).toBe('<div>');
    });

    it('should unescape &amp; to &', () => {
      expect(unescapeXML('foo &amp; bar')).toBe('foo & bar');
    });

    it('should unescape &quot; to "', () => {
      expect(unescapeXML('&quot;hello&quot;')).toBe('"hello"');
    });

    it('should unescape &#39; to single quote', () => {
      expect(unescapeXML("it&#39;s")).toBe("it's");
    });

    it('should unescape &apos; to single quote', () => {
      expect(unescapeXML("it&apos;s")).toBe("it's");
    });

    it('should handle multiple escape sequences', () => {
      expect(unescapeXML('&lt;div class=&quot;test&quot;&gt;')).toBe(
        '<div class="test">'
      );
    });

    it('should return original string if no escape sequences', () => {
      expect(unescapeXML('hello world')).toBe('hello world');
    });

    it('should handle code with JSX', () => {
      const escaped = '&lt;button onClick={() =&gt; count++}&gt;Click&lt;/button&gt;';
      expect(unescapeXML(escaped)).toBe('<button onClick={() => count++}>Click</button>');
    });
  });

  describe('escapeXML', () => {
    it('should escape < to &lt;', () => {
      expect(escapeXML('<div>')).toBe('&lt;div&gt;');
    });

    it('should escape & to &amp;', () => {
      expect(escapeXML('foo & bar')).toBe('foo &amp; bar');
    });

    it('should escape " to &quot;', () => {
      expect(escapeXML('"hello"')).toBe('&quot;hello&quot;');
    });

    it("should escape ' to &#39;", () => {
      expect(escapeXML("it's")).toBe('it&#39;s');
    });

    it('should handle multiple special characters', () => {
      expect(escapeXML('<div class="test">')).toBe(
        '&lt;div class=&quot;test&quot;&gt;'
      );
    });

    it('should return original string if no special characters', () => {
      expect(escapeXML('hello world')).toBe('hello world');
    });

    it('should be reversible with unescapeXML', () => {
      const original = '<div class="test">Hello & World</div>';
      const escaped = escapeXML(original);
      const unescaped = unescapeXML(escaped);
      expect(unescaped).toBe(original);
    });
  });
});
