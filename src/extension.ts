import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { Translator } from './translator';
import { MarkdownParser } from './markdownParser';

export function activate(context: vscode.ExtensionContext) {
  console.log('Markdown Translator extension is now active!');

  // 注册翻译单个文件的命令
  const translateFileCommand = vscode.commands.registerCommand(
    'markdown-translator.translateFile',
    async (uri?: vscode.Uri) => {
      try {
        await translateSingleFile(uri);
      } catch (error) {
        vscode.window.showErrorMessage(`翻译失败: ${error}`);
      }
    }
  );

  // 注册翻译文件夹的命令
  const translateFolderCommand = vscode.commands.registerCommand(
    'markdown-translator.translateFolder',
    async (uri?: vscode.Uri) => {
      try {
        await translateFolder(uri);
      } catch (error) {
        vscode.window.showErrorMessage(`批量翻译失败: ${error}`);
      }
    }
  );

  context.subscriptions.push(translateFileCommand, translateFolderCommand);
}

export function deactivate() {}

/**
 * 翻译单个 Markdown 文件
 */
async function translateSingleFile(uri?: vscode.Uri): Promise<void> {
  // 获取要翻译的文件
  let fileUri = uri;
  if (!fileUri) {
    const editor = vscode.window.activeTextEditor;
    if (!editor || !editor.document.fileName.endsWith('.md')) {
      vscode.window.showErrorMessage('请先打开一个 Markdown 文件');
      return;
    }
    fileUri = editor.document.uri;
  }

  // 检查是否是 Markdown 文件
  if (!fileUri.fsPath.endsWith('.md')) {
    vscode.window.showErrorMessage('只能翻译 Markdown 文件 (.md)');
    return;
  }

  // 读取文件内容
  const filePath = fileUri.fsPath;
  const content = fs.readFileSync(filePath, 'utf-8');

  // 获取配置
  const config = vscode.workspace.getConfiguration('markdown-translator');
  const apiType = config.get<'mymemory' | 'baidu' | 'youdao' | 'google' | 'deepl'>('apiType', 'mymemory');
  const apiKey = config.get<string>('apiKey', '');
  const apiSecret = config.get<string>('apiSecret', '');

  // 检查API配置 (MyMemory 不需要 API Key)
  if (apiType !== 'mymemory' && apiType !== 'google' && (!apiKey || (apiType === 'baidu' && !apiSecret))) {
    vscode.window.showErrorMessage(
      `请先配置翻译API密钥！\n\n当前配置: ${apiType}\n请在VSCode设置中配置 "markdown-translator.apiKey" 和 "markdown-translator.apiSecret"\n\n或者选择 "mymemory" 类型的翻译引擎（免费无需API Key）`
    );
    return;
  }

  // 创建翻译器
  const translator = new Translator(apiType, apiKey || undefined, apiSecret || undefined);
  const parser = new MarkdownParser(translator);

  // 显示进度
  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: '正在翻译 Markdown 文件...',
      cancellable: false
    },
    async (progress) => {
      progress.report({ increment: 0 });

      try {
        // 翻译内容
        const translatedContent = await parser.translateMarkdown(content);
        progress.report({ increment: 100 });

        // 保存翻译后的文件
        const originalDir = path.dirname(filePath);
        const originalName = path.basename(filePath, '.md');
        const translatedName = `${originalName}_zh-CN.md`;
        const translatedPath = path.join(originalDir, translatedName);

        fs.writeFileSync(translatedPath, translatedContent, 'utf-8');

        // 打开翻译后的文件
        const document = await vscode.workspace.openTextDocument(translatedPath);
        await vscode.window.showTextDocument(document);

        vscode.window.showInformationMessage(`翻译完成！文件已保存为: ${translatedName}`);
      } catch (error) {
        throw error;
      }
    }
  );
}

/**
 * 翻译文件夹中的所有 Markdown 文件
 */
async function translateFolder(uri?: vscode.Uri): Promise<void> {
  // 获取要翻译的文件夹
  let folderUri = uri;
  if (!folderUri) {
    const result = await vscode.window.showOpenDialog({
      canSelectFiles: false,
      canSelectFolders: true,
      canSelectMany: false,
      openLabel: '选择文件夹'
    });
    
    if (!result || result.length === 0) {
      return;
    }
    folderUri = result[0];
  }

  const folderPath = folderUri.fsPath;

  // 获取配置
  const config = vscode.workspace.getConfiguration('markdown-translator');
  const apiType = config.get<'mymemory' | 'baidu' | 'youdao' | 'google' | 'deepl'>('apiType', 'mymemory');
  const apiKey = config.get<string>('apiKey', '');
  const apiSecret = config.get<string>('apiSecret', '');
  const overwrite = config.get<boolean>('overwriteOriginal', false);

  // 创建翻译器
  const translator = new Translator(apiType, apiKey || undefined, apiSecret || undefined);
  const parser = new MarkdownParser(translator);

  // 查找所有 Markdown 文件
  const markdownFiles: string[] = [];
  function findMarkdownFiles(dir: string) {
    try {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory()) {
          findMarkdownFiles(fullPath);
        } else if (file.endsWith('.md')) {
          markdownFiles.push(fullPath);
        }
      }
    } catch (error) {
      console.error(`Error reading directory ${dir}:`, error);
    }
  }

  findMarkdownFiles(folderPath);

  if (markdownFiles.length === 0) {
    vscode.window.showWarningMessage('文件夹中没有找到 Markdown 文件');
    return;
  }

  // 显示进度
  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: `正在批量翻译 ${markdownFiles.length} 个 Markdown 文件...`,
      cancellable: true
    },
    async (progress, token) => {
      let successCount = 0;
      let failCount = 0;

      for (let i = 0; i < markdownFiles.length; i++) {
        if (token.isCancellationRequested) {
          vscode.window.showInformationMessage('批量翻译已取消');
          break;
        }

        const filePath = markdownFiles[i];
        const fileName = path.basename(filePath);
        
        progress.report({
          increment: (100 / markdownFiles.length),
          message: `正在处理: ${fileName} (${i + 1}/${markdownFiles.length})`
        });

        try {
          // 读取文件内容
          const content = fs.readFileSync(filePath, 'utf-8');
          
          // 翻译内容
          const translatedContent = await parser.translateMarkdown(content);
          
          // 保存文件
          if (overwrite) {
            // 覆盖原文件
            fs.writeFileSync(filePath, translatedContent, 'utf-8');
          } else {
            // 创建新文件
            const dir = path.dirname(filePath);
            const name = path.basename(filePath, '.md');
            const translatedName = `${name}_zh-CN.md`;
            const translatedPath = path.join(dir, translatedName);
            fs.writeFileSync(translatedPath, translatedContent, 'utf-8');
          }
          
          successCount++;
        } catch (error) {
          console.error(`Error translating ${filePath}:`, error);
          failCount++;
        }
      }

      // 显示结果
      if (token.isCancellationRequested) {
        vscode.window.showInformationMessage(`翻译已取消，已完成 ${successCount} 个文件`);
      } else {
        vscode.window.showInformationMessage(
          `批量翻译完成！成功: ${successCount} 个，失败: ${failCount} 个`
        );
      }
    }
  );
}