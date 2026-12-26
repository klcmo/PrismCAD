# 如何参与

欢迎提交 Issue 和 Pull Request。请先阅读 [构建说明](docs/BUILD.md) 和 [使用帮助](docs/USER_GUIDE.md)。

## 报告问题

- 用 [Bug 反馈模板](.github/ISSUE_TEMPLATE/bug.md) 提交，附上 Prism / Android / WebView 版本、文件格式与大小、复现步骤、预期和实际结果。
- 优先使用内置示例或自制的最小复现文件；无法重现时说明「是否能用内置示例重现」。
- 请勿提交客户图纸、真实项目路径、账号、签名密钥、令牌或崩溃转储。

## 提交代码

- 提交前运行 `bash scripts/test.sh`，全部通过再推送；涉及发布内容的改动再跑 `python3 scripts/check-release.py`。
- 每个 PR 解决一个问题，说明测试设备和仍未验证的行为。保持改动范围小，便于审查。
- 未经原作者许可不要再分发仓库内附的样件。

## 构建与许可

- 个人构建用 `KEYDIR="$HOME/.prism-local" bash build.sh`（本地开发密钥）；不要把你的签名密钥提交到仓库。
- 项目采用 GPL-3.0-or-later，与 CARDIS 组合时按 AGPLv3 处理，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。