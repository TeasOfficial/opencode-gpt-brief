# GPT Brief for OpenCode

[![Tests](https://github.com/TeasOfficial/opencode-gpt-brief/actions/workflows/test.yml/badge.svg)](https://github.com/TeasOfficial/opencode-gpt-brief/actions/workflows/test.yml)
[![OpenCode](https://img.shields.io/badge/OpenCode-v2-24292f)](https://opencode.ai/docs/build/plugins/)

让 OpenCode 中的 GPT 使用对应型号的 [OpenAI Codex 回复规范](https://github.com/openai/codex/tree/cfbdbdcc4a6308425c91e70d30fca332f1bdd530/codex-rs/models-manager)。切换模型时自动生效，保留你已设置的回复详细度。其他模型保持原样。

GPT Brief 由 TeasOfficial 维护，适用于 OpenCode v2，已在 **2.7.0** 验证。安装只需要 Git 和 OpenCode，无需额外 API Key 或 `npm install`。

## Agent 一键安装

把下面整段复制给能执行终端命令的 Agent。

```text
请为当前用户安装 OpenCode 插件 GPT Brief，直接执行并验证。
按 https://raw.githubusercontent.com/TeasOfficial/opencode-gpt-brief/main/INSTALL.md 操作。
只使用 TeasOfficial/opencode-gpt-brief，保留已有配置和本地改动，遇到路径冲突就停止。
最后告诉我安装路径、提交短号和 OpenCode 返回的插件状态。
```

[查看安装步骤](INSTALL.md) · [手动安装](#手动安装) · [更新与卸载](INSTALL.md#更新与卸载)

## 手动安装

首次安装可在 PowerShell、Bash 或 Zsh 中运行以下命令。`opencode debug paths config` 会返回当前用户实际使用的配置目录。

```sh
git clone https://github.com/TeasOfficial/opencode-gpt-brief.git "$(opencode debug paths config)/plugins/gpt-brief"
opencode plugin list
```

首次启动时列表可能暂时为空。等待几秒再运行 `opencode plugin list`，用 `opencode api GET /api/plugin` 确认 `gpt-brief` 的 `state.status` 为 `active`。如果仍未显示，按[验证步骤](INSTALL.md#验证)重载。无需编辑 `opencode.json` 或重复注册插件。

## 安装后有什么变化

| 选中的模型 | 回复规范 | 默认详细度 |
| --- | --- | --- |
| `gpt-6.3-astra`、`gpt-5.5` 等 13 个型号 | 该型号的 Codex 原文 | `low` |
| `gpt-daybreak-red-latest` | 该型号的 Codex 原文 | `high` |
| 快照外的 GPT，例如 `gpt-4o` | Codex 通用回复规范 | 沿用现有设置 |
| 其他模型 | 不改动 | 不改动 |

插件根据上游模型 ID 匹配[本地快照](codex/catalog.json)。它只补充缺少的写作、进度更新和最终回复等章节，保留 OpenCode 的工具、权限和原有指令。运行时不访问 GitHub，也不向额外服务发送对话。

**详细度影响表达方式。** 插件不截断输出，不修改推理强度，也不强制生成 Markdown 报告。需要独立文档时，可以在任务中指定文件名。模型实际回复还会受宿主指令和服务商支持程度影响。

<details>
<summary>模型别名和接口兼容性</summary>

插件在每次 `context` 请求中，使用提供商和模型 ID 查找上游 `modelID`，再按 Codex 的最长前缀规则匹配。支持一层命名空间，例如 `openai/gpt-5.5`。只有显示名称包含 GPT 的别名可能无法识别。

`openai`、`openai/responses`、`openai/chat` 和 `openai-compatible/responses` 适配器可接收 `textVerbosity`。已有请求、模型、变体或代理设置优先。其他适配器只接收回复规范。第三方网关可能忽略或拒绝详细度参数。

</details>

## 开发与来源

[贡献指南](CONTRIBUTING.md) · [报告问题](https://github.com/TeasOfficial/opencode-gpt-brief/issues/new) · [更新记录](CHANGELOG.md)

这是独立社区插件。Codex 片段取自 [openai/codex@cfbdbdcc](https://github.com/openai/codex/tree/cfbdbdcc4a6308425c91e70d30fca332f1bdd530)，按 [Apache License 2.0](codex/LICENSE) 提供，归属见 [NOTICE](codex/NOTICE)。
