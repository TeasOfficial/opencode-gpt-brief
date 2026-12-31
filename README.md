# GPT Brief 2.0.0

在 OpenCode 2.7.0 中使用 OpenAI Codex 的 GPT 回复规范和默认详细度。插件运行时离线读取 [本地快照](codex/catalog.json)。

## 安装

登录有仓库访问权限的 GitHub CLI 账号后，运行以下命令将插件安装到当前用户的全局插件目录。

```sh
gh repo clone TeasOfficial/opencode-gpt-brief "$HOME/.config/opencode/plugins/gpt-brief"
opencode plugin list
```

列表中出现 `gpt-brief` 即表示 OpenCode 已发现插件。使用自定义配置目录时，请将目标路径改为该目录下的 `plugins/gpt-brief`。已有 Git 安装可以在插件目录运行 `git pull --ff-only` 更新。

## 与上一版的区别

移除了自写的中文提示、固定篇幅和强制生成 Markdown 报告的要求。要交付文档时，可以直接在任务里指定文件和路径。插件不会删除历史报告，也不会限制 token 数量或调整推理强度。

## 如何应用 Codex 规范

上游版本固定在 [openai/codex 的 cfbdbdcc](https://github.com/openai/codex/tree/cfbdbdcc4a6308425c91e70d30fca332f1bdd530)。

1. [入口](index.js) 在 OpenCode V2 的 `context` 钩子中读取本次请求的模型。[匹配逻辑](policy.js) 使用提供商和模型 ID 查询上游 `modelID`，按 Codex [模型管理器](https://github.com/openai/codex/blob/cfbdbdcc4a6308425c91e70d30fca332f1bdd530/codex-rs/models-manager/src/manager.rs) 的最长前缀规则选择型号，支持一层合法的提供商命名空间。显示名称和用户消息不参与匹配。
2. 对 [官方模型清单](https://github.com/openai/codex/blob/cfbdbdcc4a6308425c91e70d30fca332f1bdd530/codex-rs/models-manager/models.json) 中的 14 个 GPT 型号，按原顺序追加该型号的写作、技术沟通、进度、最终回复和格式等相关章节。已存在的相同段落跳过。未收录的 GPT 采用 [通用提示](https://github.com/openai/codex/blob/cfbdbdcc4a6308425c91e70d30fca332f1bdd530/codex-rs/models-manager/prompt.md) 中的进度和最终回复章节，不添加默认详细度。其他模型不受影响。
3. 参照 [Codex 请求逻辑](https://github.com/openai/codex/blob/cfbdbdcc4a6308425c91e70d30fca332f1bdd530/codex-rs/core/src/client.rs)，在支持的适配器上优先保留请求、模型、变体或代理已有的详细度。没有显式设置时使用上游默认值。`gpt-6.3-astra` 等 13 个型号为 `low`，`gpt-daybreak-red-latest` 为 `high`。

## 适配范围

仅移植回复相关章节和详细度。OpenCode 继续管理系统指令、工具、权限、上下文和代理。宿主本身的规则仍会影响输出，无法保证与 Codex 客户端逐字一致。原文中的频道、文件链接和进度更新方式取决于宿主支持。官方清单以本地固定版本为准，不自动同步账户的远程模型目录。

插件使用 OpenCode 的 `textVerbosity` 选项，适用于 `openai`、`openai/responses`、`openai/chat` 和 `openai-compatible/responses` 适配器。其他适配器只接收回复规范。第三方网关可能忽略或拒绝该选项。

## 维护与验证

- 在本目录用 Node.js 24 执行 `npm test` 运行 [9 组离线测试](test/policy.test.js)。使用 `opencode plugin list` 查看插件。停用时将整个插件目录移出 `plugins/`。
- 本机已逐段对照上游 14 个型号和通用提示，并用独立 OpenCode CLI 向本地模拟 Responses 接口发出 5 次请求，核对默认低详细度、高详细度别名、显式覆盖、通用 GPT 和非 GPT。测试仅覆盖请求内容，不评估真实模型的生成结果。
- `npm run sync:codex` 使用 [提取脚本](scripts/sync-codex.mjs) 从 GitHub 获取固定版本，校验 Git 对象后重建本地快照。升级时须同时核对提交、文件对象 ID、章节名称和上游逻辑。来源和许可见 [NOTICE](codex/NOTICE) 与 [Apache 2.0](codex/LICENSE)。
