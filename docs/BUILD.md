# 构建与测试

仓库包含预构建的网页、JS 和 WASM 资源。推荐 Ubuntu 24.04、OpenJDK 17、Node 22。需要 Android 23 的编译桩、aapt、dx、zipalign、apksigner、openssl 和 unzip。最低运行平台为 Android 8.0，编译桩不等于目标 SDK。Ubuntu 包名与来源可能随镜像而异。

```sh
sudo apt-get install openjdk-17-jdk-headless libandroid-23-java dalvik-exchange aapt zipalign apksigner openssl unzip
bash scripts/test.sh
KEYDIR="$HOME/.prism-local" bash build.sh
```

默认输出 `../Prism-1.0.0-beta.1.apk`，也可设 `APK`。可设置 `ANDROID_JAR`、`TOOL_JARS` 和 `JAVA_HOME`。没有签名文件时生成本地开发密钥，无法覆盖不同证书的安装。发布者应在仓库外保管自己的 `release.p12`、`pass`，设置 `REQUIRE_SIGNING=1` 禁止临时生成。不要把凭证提交到 Git、Issue、公开附件或 PR 构建。

## 重建组件

- 解析 Worker：`node pack.cjs`。需要 `package/`、`dwg/wasm`、`occt/dist` 和 `cardis/cardis-main/port/pkg`。
- 实体内核和材质：`ESBUILD=/path/to/esbuild bash precision-build.sh`、`ESBUILD=/path/to/esbuild node art-build.cjs`，esbuild 0.25.12。
- NX：`rustup target add wasm32-unknown-unknown`，Rust 1.93，再运行 `bash nx-build.sh`。只改 JS 时 `node nx-pack.cjs && node pack.cjs`。
- 生成测试立方体：`node make-fixture.mjs`；Node 18 请加 `--experimental-wasm-return-call`。大模型压力测试 `node large-check.cjs`，需要较大内存。私人图纸和额外第三方测试库未包含。`drawing245-check.cjs` 不带参数时只测试合成数据。
- 第三方原始源码、版本和替换方法见 [第三方声明](../THIRD_PARTY_NOTICES.md)。自动化测试使用模拟页面和部分真实内核，不等于 Android 设备验证。

## 持续集成

`docs/ci.yml.example` 是未启用的 GitHub Actions 模板。维护者审核后可复制到 `.github/workflows/ci.yml`。它仅用一次性签名，不负责正式发布。未验证云端 runner 软件包来源。
