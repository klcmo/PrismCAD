# 许可与来源

Prism 原应用代码遵循 [GPL-3.0-or-later](LICENSE)。同 CARDIS 组合时按 GPLv3 第 13 条适用 [AGPLv3](LICENSE-AGPL) 对组合的要求。第三方代码保持各自许可；不把整个项目重新声明为 MIT。以下是初步清单，并非最终法律审计。对外公开前需再核实二进制与对应源码的一致性、完整性和再分发条件。

| 组件 | 来源与许可依据 |
|---|---|
| Three.js r160、GLTFLoader、BufferGeometryUtils | [上游](https://github.com/mrdoob/three.js/tree/r160)，MIT，见 `assets/three-license`、`artlib/` |
| DXF Parser 1.1.2 | [上游](https://github.com/gdsestimating/dxf-parser)，MIT，`assets/dxf-license`、`d.tgz` |
| Sculta 0.5.1 | [上游](https://github.com/wrong-nebula/sculta)，GPL-3.0-or-later，`package/`、`upstream.tar.gz` |
| LibreDWG Web 0.10.1 | [上游](https://github.com/mlightcad/libredwg-web)，GPLv3，`dwg/`、`libre-src.tgz` |
| OCCT Import 0.0.23 | [上游及子模块](https://github.com/kovacsv/occt-import-js/tree/0.0.23)，LGPL 2.1，`occt/` 和 `assets/license.occt*.txt` |
| OCCT WASM 5.29.0 | `precision/SOURCE.txt`、`occt-wasm-src.tgz`、`assets/occt8/`。封装 MIT 或 Apache-2.0，内含 OCCT 适用 LGPL-2.1 及 OCCT 例外。使用 Open CASCADE Technology。允许替换库及为调试修改而逆向工程。 |
| CARDIS | [上游](https://github.com/MadManJohnSmith/cardis)，AGPLv3，见 `cardis/cardis-main/port`、`assets/cardis-license` |
| jCADlib | [上游](https://github.com/abhinavagrawal1995/JT-file-parser)，MIT，`assets/jcadlib-license`，修改为内存读取、禁止外链和兼容信息段 |
| FerroJT、cadmpeg | `nx-wasm/`、`assets/nx-license/`，MIT / Apache-2.0，Cargo.lock 锁定依赖 |

预构建资源的源包剔除了非构建所需的上游大型测试图、研究数据与媒体。完整上游标识和替换方式见 `HISTORY-2.2.md`、`precision/SOURCE.txt`。本仓库不是任何 CAD 厂商的官方产品。
