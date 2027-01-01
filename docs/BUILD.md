# 构建与测试

仓库包含预构建的网页、JS 和 WASM 资源。推荐 Ubuntu 24.04、OpenJDK 17、Node 22。需要 Android 23 的编译桩、aapt、dx、zipalign、apksigner、openssl 和 unzip。最低运行平台为 Android 8.0，编译桩不等于目标 SDK。Ubuntu 包名与来源可能随镜像而异。

```sh
sudo apt-get install openjdk-17-jdk-headless libandroid-23-java dalvik-exchange aapt zipalign apksigner openssl unzip
bash scripts/test.sh
KEYDIR="$HOME/.prism-local" bash build.sh
```

默认输出 `../TenonCAD-1.1.0-beta.3.apk`，也可设 `APK`。可设置 `ANDROID_JAR`、`TOOL_JARS` 和 `JAVA_HOME`。没有签名文件时生成本地开发密钥，无法覆盖不同证书的安装。发布者应在仓库外保管自己的 `release.p12`、`pass`，设置 `REQUIRE_SIGNING=1` 禁止临时生成。不要把凭证提交到 Git、Issue、公开附件或 PR 构建。

## 测试

`bash scripts/test.sh` 一次性运行全部自动化测试：

- Java 测试：`FeedCheck`（双源清单与错误分类）、`DrawingStoreCheck`（本地副本）、`TestNames`（包名与格式名）、`NxArchiveCheck`（NX ZIP 与文件头）、`UpdateCheck`（版本比较规则）。
- JS 测试共 22 组：`simple-check`、`tour-check`、`engine-check`、`choices-check`、`quick-modes-check`、`field-check`、`release-check`、`home-check`、`document-check`、`cube-check`、`engineering-check`、`drawing-check`、`drawing245-check`、`paper244-check`、`art-check`、`assembly-check`、`test21`、`viewer241-check`、`ui24-check`、`kernel24-check`、`core-ui-check`、`precise-check`。

也可单独运行，例如 `node precise-check.cjs`。测试使用模拟页面和部分真实内核，不等于 Android 设备验证；真机闪退、触控、GPU 和大模型表现仍需实际设备确认。

## 发布前检查

发布或提交 PR 前运行安全与完整性检查：

```sh
python3 scripts/check-release.py
```

它扫描 Git 已跟踪文件中是否混入私钥、密钥库、令牌和私人工程文件（`.p12`、`.key`、`.prt`、`.dwg` 等），并核对 `docs/asset-checksums.json` 里 49 个应用资源的 SHA-256。发现异常会以非零退出码终止。

## 验证构建产物

发布前运行 `python3 scripts/make-feed.py`，核对签名后把 `updates/` 同步至两个仓库。

- 签名与对齐：构建脚本内已执行 `apksigner verify` 和 `zipalign -c`，失败会中止。
- 摘要：`sha256sum TenonCAD-1.1.0-beta.3.apk`，与 Release 附件上的 `*.sha256` 对照。
- 签名指纹：`keytool -printcert -jarfile <apk>` 可查看证书；公开指纹应和官方发布一致（本地开发密钥不含指纹，无法覆盖安装）。

## 重建组件

- npm 包的版本、下载地址和 SHA-512 见 [engine-packages.json](engine-packages.json)。校验后解包，勿直接执行包内安装脚本。
- 渲染：`THREE_DIR=/absolute/path/to/three ESBUILD=/path/to/esbuild bash scripts/three-build.sh`。从 three@0.162.0 的 CJS 构建浏览器全局变量与 Node 兼容入口，同步重建 glTF。r163 起移除 WebGL 1，故保留 r162。
- `sculta-3d` 的 lib/wasm、`@mlightcad/libredwg-web` 的 wasm、`occt-wasm` 的 dist 分别放入 `package/`、`dwg/`、`precision/`，同步元数据与许可证。升级后运行 `node engine-check.cjs` 核对嵌入内容和长度。

- 解析 Worker：`node pack.cjs`。需要 `package/`、`dwg/wasm`、`occt/dist` 和 `cardis/cardis-main/port/pkg`。
- 实体内核和材质：`ESBUILD=/path/to/esbuild bash precision-build.sh`、`ESBUILD=/path/to/esbuild node art-build.cjs`，esbuild 0.25.12。
- NX：`rustup target add wasm32-unknown-unknown`，Rust 1.93，再运行 `bash nx-build.sh`。只改 JS 时 `node nx-pack.cjs && node pack.cjs`。
- 生成测试立方体：`node make-fixture.mjs`；Node 18 请加 `--experimental-wasm-return-call`。大模型压力测试 `node large-check.cjs`，需要较大内存。私人图纸和额外第三方测试库未包含。`drawing245-check.cjs` 不带参数时只测试合成数据。
- 第三方原始源码、版本和替换方法见 [第三方声明](../THIRD_PARTY_NOTICES.md)。

## 持续集成

`docs/ci.yml.example` 是未启用的 GitHub Actions 模板。维护者审核后可复制到 `.github/workflows/ci.yml`。它仅用一次性签名，不负责正式发布。未验证云端 runner 软件包来源。
`field-check.cjs` 验证块属性、直引线、未展开提示和远离原点的小尺寸。可追加本地 DWG、DXF 路径。Node 18 需加 `--experimental-wasm-return-call`。`large-check.cjs` 和 `nx243-check.cjs` 分别用于大 STL 与本地 NX/JT 试读。
