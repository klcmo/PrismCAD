# Prism 2.4.0 工程文档层

当前实现是原有渲染及内核的整合，不是新的边界表示内核。工程文档仅涵盖工程模型和 DWG/DXF。PDF 与图片仍走各自的阅读器。

|边界|职责|数据归属|
|---|---|---|
|openDocument / getWorker|选择解析器，按加载代次隔离过期回调|解析器保留转换所需的原始网格或会话|
|EngineeringDocument.ingest|校验顶点、索引和装配分段，提取尺寸与单位|主线程只对用于显示的副本居中和归一化|
|mesh / toSource / toView|保存显示对象引用、包围盒中心与尺度|视图坐标 = (工程坐标 − mid) / r；不得将视图坐标直接当毫米使用|
|kernel|保存原件、分析 Worker、实体报告和最近一次实体截面信息|真实 B-Rep 句柄只存在于 OCCT Worker，主线程不构造伪实体|
|structure / appearance|零件范围、树、显隐和材质引用|显示状态不重写源文件|
|annotations / sheet|测量记录、撤销及图层与文字状态|会话级，不代表已读入原图全部 PMI|
|exporter|网格与二维转换|与 kernel.session 的实体导出相互独立|

## 运行与边界

- CAD/网格原件 → `getWorker` → `openDocument` → `show` / `ingest` → Three.js 工程网格；GLB/glTF 另带可选材质场景。
- STEP/STP/文本 BREP 可按需从原始字节读取实体，临时探测和完整分析分开。报告来自 `survey()`，有实体原件不代表存在有效闭合实体。IGES 目前仍只预览网格。
- 普通模型另存为、单件 STL、可见面取点、三点建系和屏幕剖切使用网格或其副本。实体截线、几何检查、原件曲面识别及实体导出经 OCCT。通过命中位置近似匹配预览三角区间与 OCCT 面序号，未建立全局一一映射；装配显隐及爆炸位移不应用到原件分析。
- `id` 只在本次进程有效。载入新图时先检查输入，旧解析请求的回调若已过期必须丢弃。显示状态和已计算的测量均不跨文件复用。
- 新增解析器时应补齐 `source.engine`、单位依据、索引范围、是否提供实体原件、可选外观和导出能力，并测试二维/三维切换。不可根据扩展名直接标为实体已读取。

## 测试

`node document-check.cjs`：模拟乱序返回、索引损坏、旧模型保留、网格导出及切换图纸。

`node --experimental-wasm-return-call test21.cjs`、`node --experimental-wasm-return-call core-ui-check.cjs`、`node assembly-check.cjs`：真实 OCCT 示例与模拟 WebView、坐标变换、装配及导出。未覆盖 Android 真机 GPU 和系统文件提供器。

## 2.4.0 扩展

轻量路径使用无索引全量位置数组。大 STL 由 Worker 直接转移位置缓冲；对单组模型可按顶点簇构建短时显示代理，完成导航后恢复完整几何。OCCT Worker 单独计算选面三角化、真实圆边、沿法向厚度和实体公共体积。清单及紧凑包围盒来自原位置网格。测试与边界见 README.md。

## 2.4.3  NX / JT

NxArchive 检查成员与大小，MainActivity 的 nxBlock 在需要时将本地 wasm 传给 Worker。nx-reader.js 在独立实例内读取 NX 容器和 JT 预览，交给 EngineeringDocument 的是索引网格，绝不将诊断用的实体计数标为可用 B-Rep。详见 README。
