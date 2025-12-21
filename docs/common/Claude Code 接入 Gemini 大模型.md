# Claude Code 接入 Gemini 大模型

本文档介绍如何通过 Claude Code Router 将 Gemini 大模型集成到 Claude Code 中使用。

## 前置要求

- Node.js 环境
- pnpm 包管理器
- Gemini API 密钥

## 安装步骤

### 1. 安装 Claude Code

使用 pnpm 全局安装 Claude Code:

```bash
pnpm install -g @anthropic-ai/claude-code
```

### 2. 安装 Claude Code Router

全局安装 Claude Code Router 以支持多模型路由:

```bash
pnpm install -g @musistudio/claude-code-router
```

## 配置 Gemini API

### 1. 打开配置界面

在命令行输入以下命令启动 Web UI 配置界面:

```bash
ccr ui
```

![配置界面主页](../images/image.png)

### 2. 添加 Gemini 供应商

在配置界面中点击"添加供应商"按钮:

![添加供应商](../images/image-2.png)

### 3. 选择 Gemini 模板

在供应商模板列表中选择 `gemini`:

![选择 Gemini 模板](../images/image-3.png)

### 4. 配置 API 密钥和模型

填入您的 Gemini API 密钥,并添加以下模型:
- `gemini-3-flash-preview`
- `gemini-3-pro-preview`

配置完成后点击保存:

![配置 API 密钥](../images/image-1.png)

### 5. 选择默认模型

在模型列表中选择要使用的默认模型,保存配置并重启服务:

![选择模型](../images/image-4.png)

## 启动 Claude Code

在命令行输入以下命令启动 Claude Code:

```bash
ccr code
```

![启动 Claude Code](../images/image-5.png)

启动成功后,您将看到 API Usage Billing 信息,并可以正常进行对话:

![正常运行界面](../images/image-6.png)

## 注意事项

- **配置重启**: 修改配置后必须重启 `ccr` 服务才能生效
- **登录选择**: 如果提示登录,请选择第二个选项

![登录选项](../images/image-7.png)

## 常见问题

**Q: 配置修改后不生效怎么办?**
A: 请确保重启了 `ccr` 服务。

**Q: 支持哪些 Gemini 模型?**
A: 目前支持 `gemini-3-flash-preview` 和 `gemini-3-pro-preview` 等模型。

**Q: 如何切换使用的模型?**
A: 在 Web UI 的模型选择界面切换模型后,保存并重启服务即可。
