import * as fs from 'fs';
import * as path from 'path';

/**
 * 文件工具类，用于批量处理文件
 */
export class FileUtils {
  /**
   * 递归查找文件夹中的所有 Markdown 文件
   */
  static findMarkdownFiles(folderPath: string): string[] {
    const markdownFiles: string[] = [];

    const traverse = (currentPath: string) => {
      try {
        const items = fs.readdirSync(currentPath);

        for (const item of items) {
          const fullPath = path.join(currentPath, item);
          const stat = fs.statSync(fullPath);

          if (stat.isDirectory()) {
            // 跳过 node_modules、.git 等目录
            if (!FileUtils.shouldSkipDirectory(item)) {
              traverse(fullPath);
            }
          } else if (FileUtils.isMarkdownFile(item)) {
            markdownFiles.push(fullPath);
          }
        }
      } catch (error) {
        console.error(`Error traversing directory ${currentPath}:`, error);
      }
    };

    traverse(folderPath);
    return markdownFiles;
  }

  /**
   * 检查是否应该跳过该目录
   */
  private static shouldSkipDirectory(dirName: string): boolean {
    const skipDirs = [
      'node_modules',
      '.git',
      '.vscode',
      '.idea',
      '__pycache__',
      'dist',
      'build',
      'out',
      'coverage'
    ];
    return skipDirs.includes(dirName);
  }

  /**
   * 检查文件是否是 Markdown 文件
   */
  static isMarkdownFile(fileName: string): boolean {
    const markdownExtensions = ['.md', '.markdown', '.mdown', '.mkd', '.mkdn'];
    const ext = path.extname(fileName).toLowerCase();
    return markdownExtensions.includes(ext);
  }

  /**
   * 生成翻译后的文件名
   */
  static generateTranslatedFileName(originalPath: string, overwrite: boolean = false): string {
    if (overwrite) {
      return originalPath;
    }
    
    const dir = path.dirname(originalPath);
    const ext = path.extname(originalPath);
    const name = path.basename(originalPath, ext);
    const translatedName = `${name}_zh-CN${ext}`;
    return path.join(dir, translatedName);
  }

  /**
   * 备份原始文件
   */
  static backupOriginalFile(filePath: string): string | null {
    try {
      const dir = path.dirname(filePath);
      const ext = path.extname(filePath);
      const name = path.basename(filePath, ext);
      const backupName = `${name}_backup${ext}`;
      const backupPath = path.join(dir, backupName);
      
      const content = fs.readFileSync(filePath, 'utf-8');
      fs.writeFileSync(backupPath, content, 'utf-8');
      
      return backupPath;
    } catch (error) {
      console.error(`Failed to backup file ${filePath}:`, error);
      return null;
    }
  }

  /**
   * 读取文件内容
   */
  static readFile(filePath: string): string {
    try {
      return fs.readFileSync(filePath, 'utf-8');
    } catch (error) {
      throw new Error(`无法读取文件 ${filePath}: ${error}`);
    }
  }

  /**
   * 写入文件内容
   */
  static writeFile(filePath: string, content: string): void {
    try {
      // 确保目录存在
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(filePath, content, 'utf-8');
    } catch (error) {
      throw new Error(`无法写入文件 ${filePath}: ${error}`);
    }
  }

  /**
   * 获取文件大小（KB）
   */
  static getFileSize(filePath: string): number {
    try {
      const stat = fs.statSync(filePath);
      return stat.size / 1024; // 转换为 KB
    } catch (error) {
      return 0;
    }
  }

  /**
   * 检查文件是否存在
   */
  static fileExists(filePath: string): boolean {
    return fs.existsSync(filePath);
  }

  /**
   * 获取相对路径
   */
  static getRelativePath(basePath: string, targetPath: string): string {
    return path.relative(basePath, targetPath);
  }

  /**
   * 创建翻译报告
   */
  static createTranslationReport(
    folderPath: string,
    successFiles: string[],
    failedFiles: Array<{ path: string; error: string }>
  ): string {
    const report = [
      'Markdown 文件翻译报告',
      '='.repeat(50),
      `翻译时间: ${new Date().toLocaleString()}`,
      `目标文件夹: ${folderPath}`,
      `成功文件数: ${successFiles.length}`,
      `失败文件数: ${failedFiles.length}`,
      '',
      '成功翻译的文件:',
      ...successFiles.map(file => `  ✓ ${this.getRelativePath(folderPath, file)}`),
      '',
      '翻译失败的文件:'
    ];

    if (failedFiles.length > 0) {
      failedFiles.forEach(({ path: filePath, error }) => {
        report.push(`  ✗ ${this.getRelativePath(folderPath, filePath)}`);
        report.push(`    错误: ${error}`);
      });
    } else {
      report.push('  无');
    }

    return report.join('\n');
  }
}