import { Translator, TranslationResult } from './translator';

export interface MarkdownSegment {
  type: 'text' | 'code' | 'inlineCode' | 'link' | 'image';
  content: string;
  original: string;
  start: number;
  end: number;
}

export class MarkdownParser {
  private translator: Translator;

  constructor(translator: Translator) {
    this.translator = translator;
  }

  /**
   * 解析 Markdown 文本，识别不同类型的片段
   */
  parseMarkdown(content: string): MarkdownSegment[] {
    const segments: MarkdownSegment[] = [];
    let position = 0;
    const length = content.length;

    while (position < length) {
      // 检查代码块
      const codeBlockMatch = this.matchCodeBlock(content, position);
      if (codeBlockMatch) {
        segments.push({
          type: 'code',
          content: codeBlockMatch.content,
          original: codeBlockMatch.fullMatch,
          start: position,
          end: position + codeBlockMatch.fullMatch.length
        });
        position += codeBlockMatch.fullMatch.length;
        continue;
      }

      // 检查行内代码
      const inlineCodeMatch = this.matchInlineCode(content, position);
      if (inlineCodeMatch) {
        segments.push({
          type: 'inlineCode',
          content: inlineCodeMatch.content,
          original: inlineCodeMatch.fullMatch,
          start: position,
          end: position + inlineCodeMatch.fullMatch.length
        });
        position += inlineCodeMatch.fullMatch.length;
        continue;
      }

      // 检查链接
      const linkMatch = this.matchLink(content, position);
      if (linkMatch) {
        segments.push({
          type: 'link',
          content: linkMatch.content,
          original: linkMatch.fullMatch,
          start: position,
          end: position + linkMatch.fullMatch.length
        });
        position += linkMatch.fullMatch.length;
        continue;
      }

      // 检查图片
      const imageMatch = this.matchImage(content, position);
      if (imageMatch) {
        segments.push({
          type: 'image',
          content: imageMatch.content,
          original: imageMatch.fullMatch,
          start: position,
          end: position + imageMatch.fullMatch.length
        });
        position += imageMatch.fullMatch.length;
        continue;
      }

      // 普通文本
      const textEnd = this.findNextSpecialChar(content, position);
      const textContent = content.substring(position, textEnd);
      
      if (textContent.trim()) {
        segments.push({
          type: 'text',
          content: textContent,
          original: textContent,
          start: position,
          end: textEnd
        });
      } else {
        // 保留空白字符
        segments.push({
          type: 'text',
          content: textContent,
          original: textContent,
          start: position,
          end: textEnd
        });
      }
      
      position = textEnd;
    }

    return segments;
  }

  /**
   * 翻译 Markdown 内容
   */
  async translateMarkdown(content: string): Promise<string> {
    const segments = this.parseMarkdown(content);
    let translatedContent = '';

    for (const segment of segments) {
      if (segment.type === 'text') {
        const result = await this.translator.translateText(segment.content);
        translatedContent += result.success ? result.translatedText : segment.content;
      } else {
        // 代码块、行内代码、链接、图片等不翻译
        translatedContent += segment.original;
      }
    }

    return translatedContent;
  }

  /**
   * 匹配代码块 (```code```)
   */
  private matchCodeBlock(content: string, start: number): { fullMatch: string; content: string } | null {
    const codeBlockRegex = /^```[\s\S]*?\n([\s\S]*?)\n```/g;
    codeBlockRegex.lastIndex = start;
    const match = codeBlockRegex.exec(content);
    
    if (match && match.index === start) {
      return {
        fullMatch: match[0],
        content: match[1]
      };
    }
    return null;
  }

  /**
   * 匹配行内代码 (`code`)
   */
  private matchInlineCode(content: string, start: number): { fullMatch: string; content: string } | null {
    if (content[start] === '`') {
      let end = start + 1;
      while (end < content.length && content[end] !== '`') {
        end++;
      }
      if (end < content.length) {
        const fullMatch = content.substring(start, end + 1);
        const codeContent = content.substring(start + 1, end);
        return { fullMatch, content: codeContent };
      }
    }
    return null;
  }

  /**
   * 匹配链接 [text](url)
   */
  private matchLink(content: string, start: number): { fullMatch: string; content: string } | null {
    if (content[start] === '[') {
      let bracketEnd = start + 1;
      while (bracketEnd < content.length && content[bracketEnd] !== ']') {
        bracketEnd++;
      }
      
      if (bracketEnd < content.length && content[bracketEnd + 1] === '(') {
        let parenEnd = bracketEnd + 2;
        while (parenEnd < content.length && content[parenEnd] !== ')') {
          parenEnd++;
        }
        
        if (parenEnd < content.length) {
          const fullMatch = content.substring(start, parenEnd + 1);
          const linkText = content.substring(start + 1, bracketEnd);
          return { fullMatch, content: linkText };
        }
      }
    }
    return null;
  }

  /**
   * 匹配图片 ![alt](url)
   */
  private matchImage(content: string, start: number): { fullMatch: string; content: string } | null {
    if (content[start] === '!' && content[start + 1] === '[') {
      let bracketEnd = start + 2;
      while (bracketEnd < content.length && content[bracketEnd] !== ']') {
        bracketEnd++;
      }
      
      if (bracketEnd < content.length && content[bracketEnd + 1] === '(') {
        let parenEnd = bracketEnd + 2;
        while (parenEnd < content.length && content[parenEnd] !== ')') {
          parenEnd++;
        }
        
        if (parenEnd < content.length) {
          const fullMatch = content.substring(start, parenEnd + 1);
          const altText = content.substring(start + 2, bracketEnd);
          return { fullMatch, content: altText };
        }
      }
    }
    return null;
  }

  /**
   * 查找下一个特殊字符位置
   */
  private findNextSpecialChar(content: string, start: number): number {
    let i = start;
    while (i < content.length) {
      const char = content[i];
      
      // 检查是否是特殊字符的起始
      if (char === '`' || char === '[' || char === '!' || 
          (char === '!' && i + 1 < content.length && content[i + 1] === '[')) {
        return i;
      }
      
      // 检查代码块起始
      if (char === '`' && i + 2 < content.length && 
          content[i + 1] === '`' && content[i + 2] === '`') {
        return i;
      }
      
      i++;
    }
    return content.length;
  }
}