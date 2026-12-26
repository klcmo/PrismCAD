# 棱镜看图 2.2.0

> 本文档是 1.0 公开版之前内部开发历程的归档，用于追溯各引擎的来源、版本和重建方式。对外版本号从 1.0.0-beta.1 重新编号，功能汇总见 [CHANGELOG](CHANGELOG.md)。

原应用代码按 GPL-3.0-or-later 发布，本版与 CARDIS 的组合作品遵循 AGPLv3（assets/cardis-license）及 GPLv3 第 13 条，见 assets/LICENSE。独立项目，并非 Sculta 官方客户端。
Sculta 0.5.1：https://github.com/wrong-nebula/sculta ，upstream.tar.gz 为 v0.5.1 Rust 源码和构建脚本，package/ 为 npm sculta-3d 0.5.1 实际使用的发布包，WASM 使用 npm 版本。pack.cjs 将 edge.mjs 转成经典 Worker 脚本并内嵌 WASM。Three.js r160 与 dxf-parser 1.1.2 按 MIT 授权，见 assets/*-license，d.tgz 含 DXF 解析器源码。
Ubuntu 24.04 arm64，Node 18+、JDK17、Android SDK android-23 android.jar、aapt、dx(com.android.dx.jar)、zipalign、apksigner、openssl、unzip。运行 node pack.cjs && node check.cjs && bash build.sh。可用 ANDROID_JAR、JAVA_HOME、TOOL_JARS 覆盖路径。首次构建会在上层目录自动创建自己的签名密钥，请妥善保管。应用无需网络权限。

1.1 新增 dwg/（@mlightcad/libredwg-web 0.10.1、GPLv3，源代码 libre-src.tgz，参见 bindings/javascript/README.md）、occt/（occt-import-js 0.0.23、LGPLv2.1，含导入接口源码，完整上游含 OCCT 子模块见 https://github.com/kovacsv/occt-import-js/tree/0.0.23 及 https://github.com/Open-Cascade-SAS/OCCT ）。保留各组件许可。可替换两库的 JS/WASM 后运行 node pack.cjs 重新链接，pack 脚本仅调整加载方式。node verify.cjs 检查新增格式，line.dwg 来自 LibreDWG 测试集 test/test-data/2007/Line.dwg。使用 Node 18+。App 的 DWG 仅为二维线稿近似预览，非完整 CAD 查看器；STEP/IGES 导出经三角化，BREP 无单位标签。请保留原文件。

1.2：CARDIS（https://github.com/MadManJohnSmith/cardis，AGPLv3）Rust 和 wasm-bindgen 源码位于 cardis/cardis-main/port，pkg/port_bg.wasm 已与官方浏览器部署核对；box.sample、curved-surface.sample 为该项目 site/viewer/samples 合成样例。pack.cjs 封装其 JS 接口到经典 worker，cardis/reader.js 是新增的离线网格适配器。plugins.json 声明按需加载映射。按上文命令构建和运行 verify.cjs。仅试读 CATIA V5 单零件的三角形网格；请勿用于生产加工。无网络服务。

1.3：src/de 为 MIT jCADlib（https://github.com/abhinavagrawal1995/JT-file-parser），改成内存读取、移除外链加载，src/geom 替代 AWT 和向量库。src/Nx.java：试读单个连续 JT 8.x/9.x 网格，包括部分 NX .prt 或单件 ZIP。仅用首个有效 JT 场景，默认按米转毫米；不保证还原全部几何、单位、装配和精确参数。只打开可信来源的小型文件。nxcheck.cjs 以 Nx.read 返回的字节文件和导出路径前缀为参数。不附带用户样件。

1.4.0：assets/engineering.js 提供锐边识别、仅改变明暗的平滑法线、实体/着色带边线/消隐线/透明/三角线框、WebGL2 屏幕空间环境遮蔽和轮廓、XYZ 开口剖切、可见表面测量、方向立方体。DXF、DWG 基础二维线稿不使用三维工程工具。角度以第二点为顶点，半径和直径由三点外接圆计算；无单位标签的模型显示模型单位。所有测量均为网格近似，不能作为加工依据。剖切和测量不写入模型，当前视图 PNG 可保存屏幕标注。测试：node check.cjs、node verify.cjs、node engineering-check.cjs。用 bash build.sh 构建。

1.5.0：parts-worker.js 传递 OCCT 的 root、网格名、颜色、面颜色与索引区间，提供 Sculta 生成的七件式法兰演示。assets/assembly.js 实现零件树、选中、隔离、显示/隐藏、爆炸、原位置单件 STL、网格面积和方向一致性/闭合边检查后的体积近似。重叠不扣除，外链不加载，密度按 g/cm³ 手工输入，质量为均质实心估值。普通导出仍合并原位置网格；当前视图 PNG 保留屏幕效果。单件点击「属性」进入「装配示例」。组装逻辑测试 node assembly-check.cjs（使用模拟页面和渲染器，不等于真机图形测试）。重新生成内核 node pack.cjs 后用 bash build.sh 构建。

2.0.0：首批 OCCT 8 B-Rep 能力，通过 occt-wasm 5.29.0（MIT/Apache-2.0；内含的 OCCT 按 LGPL 2.1 及 OCCT 例外）单独在 Web Worker 内运行，推荐 Android System WebView 114+。不含 OCCT 全量工具包或原生 AIS。软件使用 Open CASCADE Technology。原始包 precision/，前端源码 precise.mjs、assets/precision.js，occt-wasm-src.tgz 是上游 v5.29.0 源码。OCCT 子模块和重建方式见 precision/SOURCE.txt；对应源代码可下载 https://github.com/andymai/OCCT/tree/e9a3596c0854df050ce5a07a8da89f3df071c081 。许可与出处在 assets/occt8/。可替换 precision/dist/occt-wasm.wasm 后重建。保留许可证并可为修改库和调试这些修改而逆向工程。

源码含已构建资产，直接 bash build.sh 即可打包。重建 Worker：node pack.cjs；安装 esbuild 0.25.12 后执行 ESBUILD=/绝对路径/esbuild bash precision-build.sh 。可选 node make-demo.mjs 生成实体示例。建议 Node 22+，Node 18.19 测试请使用 node --experimental-wasm-return-call precise-check.cjs、node --experimental-wasm-return-call core-ui-check.cjs；node drawing-check.cjs。后者分别测试内核、模拟 Bridge 和基本文字/图层，非安卓真机测试。

STEP/STP、文本 BREP 先通过旧导入模块预览，再按需从原始文件重读实体，不把网格反向拼成实体。实体分析针对全部几何，重叠不扣除。IGES 预览仍为网格。HLR 投影最终以折线绘制；DWG/DXF 绘图非完整工程复现。PaperActivity 只缓存一个 PDF 本地副本并按页光栅化，不支持加密 PDF。普通 3D 保留原有浏览功能，未新增动画。
2.0.1：方向立方体点击切换视角，拖动旋转，长按移动；说明窗口可归位。

2.1.0：集成方向立方体可见性修复、单击直线测长、XYZ 分量测量、按住 320 ms 放大取点、平面与曲面识别、标注撤销重做及二维校准。STEP、STP、文本 BREP 原模型上按需调用 OCCT，选直线和曲面前需恢复全部零件并关闭剖切；网格只能量特征边，曲面上的网格边可能是弦。DWG/DXF 的 LINE 和无凸度折线可单点取长度，校准用最近一次有效长度。其他图片和 PDF 按当前页校准，不可替代工程原图。三维 GLB / glTF 材质模式只读自包含资源，工程模式仍是独立网格。使用系统发送/打开的文件需提供可读的 content URI 与可识别的文件名。不含 AI。

Three.js r160 的 GLTFLoader 和 BufferGeometryUtils 节选在 artlib/（MIT）。修改后用 ESBUILD=/path/to/esbuild node art-build.cjs 重建。Node 测试补充：node cube-check.cjs、node art-check.cjs、node --experimental-wasm-return-call test21.cjs。最后一项使用真实 OCCT、Three.js 投影和模拟 Android 页面环境。图片解码和真实 GPU、Android 文件关联与触屏行为仍需真机验证。

2.1.1：改进 Android 的 VIEW 和单文件 SEND 入口，兼容 EXTRA_STREAM、data 和 ClipData，支持从显示名、文档路径、常见文件头、提供方及来源 MIME 推断扩展名。类型不明的文档可能也会在系统候选中显示棱镜，这并不表示支持所有格式。只读取获授权的 content URI；旧式 file URI 需在系统文档选择器中重选。不依赖全盘访问权限。来源应用私有列表仍可能不展示。运行 node associations.cjs 可再生成 Manifest 关联规则。识别测试：mkdir -p /tmp/prism-test && javac -d /tmp/prism-test src/IncomingName.java TestNames.java && java -cp /tmp/prism-test io.github.local.prismview.TestNames。

2.1.2：关于页分类展开。装配、显示、测量、剖切可收起保留工具。两圆中心距按两组各三点拟合，取两圆心空间距离，非孔轴间距。测量仅供参考。

2.1.3：文件栏收起后隐藏标题和统计，横屏释放侧栏空间，「文件」恢复，偏好由 Android 本地保存。三维和 DWG/DXF 浏览时双击局部放大，再次双击回到原视角；复位或换图清除临时视角。三维显示面板可切换单指平移，独立方向立方体不受限。

2.1.4：顶部打开、文件名及更多菜单，底部固定视图工具；空白点击、选件与快捷操作、沉浸看图，返回优先处理网页弹窗及当前工具。浏览快捷选件适用于工程网格，原始材质请切回工程显示。

2.1.5：三维和 DWG/DXF 双击缩放与返回、复位和标准视角切换使用可打断的逐帧相机过渡。工具面板、菜单入场与按键反馈；跟随 WebView 减少动态效果偏好，也可在看图设置中本次关闭。

2.1.6：左上独立 SVG 模型方向标，随视角同步，XYZ 正方向为红绿蓝实线；网格仅在空白深度上绘制。显示面板重排，流畅/自动/高清渲染像素预算与边缘滤波改进。仅调显示，不改原始几何。

2.1.7：显示 → 坐标系。三维网格 WCS、三点右手 UCS、点查询、沿当前轴测距、原点定位、基准面与世界方向标。导入后、居中前网格为基准，非源文件自带 UCS。参考叠加不参与遮挡和几何导出；爆炸图或原始材质模式下隐藏。切换模型会清除 UCS。

2.1.8：仅修复模型三轴箭头的尖端露线，轴杆和箭头使用同一个闭合 SVG 轮廓。

2.2.0：assets/document.js 管理单个工程文档，保留解析来源、网格到工程坐标变换、装配结构、材质、二维图层、当前标注和单位；导出会话与 OCCT 8 原件和实体会话相互独立。文件名打开工程摘要。实体与拓扑由 OCCT Worker 持有，主线程仅持报告和句柄，网格不反向生成实体。采用文档代次丢弃过期的加载回调。二维图片/PDF 仍使用独立阅读器。

工程文档使用与边界见 ARCHITECTURE.md；文档切换回归：node document-check.cjs。
