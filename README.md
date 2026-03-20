# Markdown Translator VSCode Extension

一个 VSCode 扩展，能够将 Markdown 文件中的英文内容翻译为中文，同时保留 Markdown 格式和代码块。

## 功能特性

- ✅ **保留 Markdown 格式**：标题、列表、链接、图片等格式保持不变
- ✅ **不翻译代码块**：代码块（```code```）和行内代码（`code`）内容不会被翻译
- ✅ **支持批量处理**：可以翻译单个文件或整个文件夹中的所有 Markdown 文件
- ✅ **多种翻译 API**：支持 MyMemory、百度、有道、Google、DeepL 等多种翻译引擎
- ✅ **智能识别**：自动识别 Markdown 语法元素，只翻译文本内容
- ✅ **备份功能**：可选项创建原始文件的备份
- ✅ **进度显示**：翻译过程中显示实时进度
- ✅ **错误报告**：生成详细的翻译报告

## 安装

### 从源代码安装

1. 克隆仓库或下载源代码
2. 在项目目录中运行：
   ```bash
   npm install
   ```
3. 编译 TypeScript 代码：
   ```bash
   npm run compile
   ```
4. 在 VSCode 中按 `F5` 启动扩展开发主机
5. 或者使用 `vsce` 打包为 `.vsix` 文件：
   ```bash
   npm install -g vsce
   vsce package
   ```

## 使用方法

### 翻译单个文件

1. 打开一个 Markdown 文件（.md）
2. 使用以下方式之一：
   - **右键菜单**：在编辑器区域右键 → "翻译当前 Markdown 文件"
   - **命令面板**：按 `Ctrl+Shift+P` → 输入 "翻译当前 Markdown 文件"
   - **资源管理器**：在文件上右键 → "翻译当前 Markdown 文件"

### 批量翻译文件夹

1. 在资源管理器中右键点击文件夹
2. 选择 "翻译文件夹中的所有 Markdown 文件"
3. 或者使用命令面板输入 "翻译文件夹中的所有 Markdown 文件"

### 翻译结果

默认情况下，翻译后的文件会以 `_zh-CN.md` 后缀保存。例如：
- `README.md` → `README_zh-CN.md`
- `documentation.md` → `documentation_zh-CN.md`

## 配置

### API 配置

在 VSCode 设置中搜索 "Markdown Translator" 进行配置：

```json
{
  "markdown-translator.apiType": "mymemory", // mymemory/百度/有道/DeepL/Google
  "markdown-translator.apiKey": "", // 百度/有道/DeepL 的 App Key (mymemory不需要)
  "markdown-translator.apiSecret": "", // 百度/有道的 Secret Key
  "markdown-translator.overwriteOriginal": false, // 是否覆盖原文件
  "markdown-translator.createBackup": true // 是否创建备份
}
```

### API 选择建议

1. **MyMemory（推荐 - 默认）**：
   - ✅ 免费，无需 API Key
   - 免费额度：每 IP 1000 字/天
   - 优点：无需配置，直接可用

2. **百度翻译**：
   - 免费，每月 100 万字符额度
   - 国内访问速度快、稳定
   - 需要申请 API Key

3. **有道翻译**：
   - 免费，有一定限额
   - 国内访问速度快
   - 需要申请 API Key

4. **DeepL API**：
   - 需要注册获取免费 API 密钥
   - 每月有免费额度（500,000 字符）
   - 翻译质量较高
   - 国外服务器，国内可能访问较慢

5. **Google Translate**：
   - 免费，无需 API 密钥
   - ⚠️ 国内可能无法访问

### 获取百度翻译 API 密钥

1. 访问 [百度翻译开放平台](https://fanyi-api.baidu.com/)
2. 注册账号并登录
3. 进入管理控制台 → 创建应用
4. 获取 **AppID** 和 **密钥（Secret Key）**
5. 在 VSCode 设置中配置：

```json
{
  "markdown-translator.apiType": "baidu",
  "markdown-translator.apiKey": "您的AppID",
  "markdown-translator.apiSecret": "您的密钥"
}
```

### 获取有道翻译 API 密钥

1. 访问 [有道智云](https://ai.youdao.com/)
2. 注册账号并创建应用
3. 获取 **应用ID（AppKey）** 和 **应用密钥（AppSecret）**
4. 在 VSCode 设置中配置：

```json
{
  "markdown-translator.apiType": "youdao",
  "markdown-translator.apiKey": "您的AppKey",
  "markdown-translator.apiSecret": "您的AppSecret"
}
```

## 技术细节

### 支持的 Markdown 元素

| 元素类型 | 是否翻译 | 说明 |
|---------|---------|------|
| 普通文本 | ✅ | 所有段落文本都会被翻译 |
| 标题 (#) | ✅ | 标题文本会被翻译 |
| 列表项 | ✅ | 列表内容会被翻译 |
| 代码块 (```) | ❌ | 代码内容保持原样 |
| 行内代码 (`) | ❌ | 代码内容保持原样 |
| 链接文本 | ✅ | 链接描述文本会被翻译 |
| 链接 URL | ❌ | URL 地址保持原样 |
| 图片 alt 文本 | ✅ | 图片替代文本会被翻译 |
| 图片 URL | ❌ | 图片地址保持原样 |
| 引用块 | ✅ | 引用内容会被翻译 |
| 表格内容 | ✅ | 表格中的文本会被翻译 |

### 文件处理逻辑

1. **解析阶段**：将 Markdown 文件分解为文本段和代码段
2. **翻译阶段**：只翻译文本段，跳过代码段
3. **重组阶段**：将翻译后的文本和原始代码重新组合
4. **保存阶段**：生成新的文件或覆盖原文件

## 项目结构

```
markdown-translator-extension/
├── src/
│   ├── extension.ts          # VSCode 扩展入口点
│   ├── translator.ts         # 翻译器核心（MyMemory/百度/有道/Google/DeepL）
│   ├── markdownParser.ts     # Markdown 解析器
│   └── fileUtils.ts          # 文件工具类（批量处理）
├── out/                      # 编译后的 JavaScript 文件
├── .vscode/
│   ├── launch.json          # 调试配置
│   ├── tasks.json           # 任务配置
│   └── extensions.json      # 扩展推荐
├── package.json             # 扩展清单
├── tsconfig.json            # TypeScript 配置
├── .eslintrc.json           # ESLint 配置
└── README.md                # 本文件
```

## 开发指南

### 环境要求

- Node.js >= 14.x
- VSCode >= 1.60.0
- TypeScript >= 4.3.2

### 开发命令

```bash
# 安装依赖
npm install

# 编译 TypeScript
npm run compile

# 监视模式编译
npm run watch

# 运行测试
npm test

# 代码检查
npm run lint
```

### 调试

1. 打开项目文件夹
2. 按 `F5` 启动扩展开发主机
3. 在新窗口中测试扩展功能
4. 使用调试控制台查看日志

## 常见问题

### Q: 翻译速度慢怎么办？
A: 免费 API 可能有速率限制，建议：
- 分批处理大文件
- 使用 DeepL API（质量更好）
- 调整翻译策略，避免频繁请求

### Q: 如何翻译特定部分而不翻译其他部分？
A: 使用 HTML 注释包裹不想翻译的内容：
```markdown
<!-- notranslate -->
This text will not be translated.
<!-- /notranslate -->
```

### Q: 支持其他语言吗？
A: 当前版本专注于英文到中文翻译，但可以修改代码支持其他语言对。

### Q: 如何排除某些文件或文件夹？
A: 扩展会自动跳过常见开发目录（node_modules, .git 等）。

## 贡献指南

1. Fork 项目
2. 创建功能分支
3. 提交更改
4. 推送到分支
5. 创建 Pull Request

## 许可证

MIT License

## 支持

如有问题或建议，请：
1. 查看 [GitHub Issues](https://github.com/your-repo/issues)
2. 提交新的 Issue
3. 或通过邮件联系

---

**注意**：使用翻译 API 时请遵守相关服务条款，注意免费额度和使用限制。