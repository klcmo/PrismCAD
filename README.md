# 榫迹 · TenonCAD

在 Android 手机上用的看图工具：看 CAD 图纸、转三维模型、测尺寸。文件在本机解析，不用注册。

本地开发版：1.0 Beta 5 · [现场看图说明](docs/USER_GUIDE.md#现场看图)

**[上一版 1.0 Beta 1](https://github.com/klcmo/TenonCAD/releases/tag/v1.0.0-beta.1)** · Android 8.0+ · 测试版，请保留原图。

## 第一次用

打开文件，或点首页「四孔法兰」。单指旋转，双指缩放和平移。点「测量」试测孔径，点文件名查看单位和解析状态。

| 文件 | 支持情况 |
| --- | --- |
| STEP、STP、文本 BREP | 浏览、剖切、按需分析原件 |
| STL、OBJ、GLB、glTF、IGES 等 | 网格浏览与测量 |
| DWG、DXF、图片、PDF | 看图、测距；图片需校准比例 |
| 部分 NX PRT、JT、CATPart | 实验性预览，可能缺件 |

## 内置引擎

| 引擎 | 用途 | 版本与链接 |
| --- | --- | --- |
| Three.js | 三维渲染 | [r162](https://github.com/mrdoob/three.js/tree/r162)，MIT |
| OCCT Import | STEP/IGES/BREP 实体导入 | [0.0.23](https://github.com/kovacsv/occt-import-js/tree/0.0.23)，LGPL 2.1 |
| OCCT / occt-wasm | 工程内核（曲面、测量、剖切） | [5.32.0](https://github.com/andymai/occt-wasm)，封装 MIT / Apache-2.0，OCCT LGPL 2.1 + 例外 |
| Sculta | 三角网格修复 | [0.6.0](https://github.com/wrong-nebula/sculta)，MIT |
| LibreDWG Web | DWG 解析（实验性） | [0.10.5](https://github.com/mlightcad/libredwg-web)，GPLv3 |
| DXF Parser | DXF 解析 | [1.1.2](https://github.com/gdsestimating/dxf-parser)，MIT |
| jCADlib | JT 解析（实验性） | [JT-file-parser](https://github.com/abhinavagrawal1995/JT-file-parser)，MIT |
| CARDIS | NX/JT 辅助解析 | [CARDIS](https://github.com/MadManJohnSmith/cardis)，AGPLv3 |
| FerroJT / cadmpeg | NX PRT 预览（实验性） | Rust WASM，MIT / Apache-2.0 |

完整许可与来源：**[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)**

网格和图片测量不能替代加工原图。更新检查默认关闭。[隐私与更新](docs/UPDATES.md)

[使用手册](docs/USER_GUIDE.md) · [构建](docs/BUILD.md) · [更新记录](CHANGELOG.md) · [贡献](CONTRIBUTING.md) · [安全](SECURITY.md) · [许可](THIRD_PARTY_NOTICES.md) · [反馈](https://github.com/klcmo/TenonCAD/issues)