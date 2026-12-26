# APEX 弯道档案 · Ferrari F1-75

[打开影棚](https://joydivisor.github.io/f1-75-studio/)　·　[拆解](https://joydivisor.github.io/f1-75-studio/#parts)　·　[风洞](https://joydivisor.github.io/f1-75-studio/#wind)　·　[实车对照](https://joydivisor.github.io/f1-75-studio/compare/)

2022 年法国大奖赛，保罗·里卡尔。以夏尔·勒克莱尔的 16 号赛车为例，沿着气流经过的路线，看看一辆地面效应赛车是怎样工作的。

![整车影棚](preview/studio/home.jpg)

## 从哪里开始

- **整车**　拖动旋转，滚轮或双指缩放。打开「视角 → 特写」可以贴近看 75 周年标志、侧箱进气口、轮胎、方向盘和前翼碳纤维。
- **拆解**　点一下车身，9 个总成依次分开。把滑块拖到「零件」，再点感兴趣的部件。目录里可以按中英文名搜索 129 个部件，按「装车位置」回到原处。
- **设计故事**　在「部件目录」中切换到「设计故事」。从前翼、轮胎一路看到底板入口和扩散器，六段讲解各有对应的三维机位。
- **风洞**　切换全车、底板和前后翼。选「前后翼」再开 DRS，镜头靠近活动襟翼。在同一机位反复开关，看看浅蓝色流线怎样穿过翼缝。暂停以后仍可旋转、放大。
- **实车对照**　12 组法国站实拍支持滑动、双图和轮廓叠加。点击「同角度看 3D」恢复相机与配胎，按住「按住看实车」临时查看照片。

![风洞全车流线](preview/studio/wind.jpg)

## 模型与流线

装配姿态下，模型长 5609.5 毫米、宽 1998.9 毫米、高 1142.5 毫米。外形依据公开照片、厂商数据和复刻件复原。内部结构、管线和仪表数值用于讲解。查看[尺寸核对](尺寸核对.md)和[各机位原片](compare/实拍资料与标定.md)。

风洞从导出的网格构建对称流场，分开计算 DRS 关闭和开启状态，再用四阶 Runge–Kutta 法追踪流线。最细网格步长为 20 毫米。网页按襟翼位置插值，80–320 km/h 滑杆改变示踪光点的移动速度，动画按 1/22 的时间比例显示。该近似用于观察气流方向，不能给出下压力或阻力系数。

![法国站实拍与影棚对照](preview/studio/comparison.jpg)

## 离线与开发

离线使用时，保留 `index.html` 和同级的 `compare/` 文件夹，直接用支持 WebGL 2 的浏览器打开 `index.html`。初始模型、材质、流线和缩略图已打进页面，无需启动服务器。

本地开发使用 Node.js 22 或更新版本和桌面版 Chrome。安装依赖后可以单独修改页面。完整重建会先生成模型和阴影，再从模型计算流线、导出对照图。

```sh
npm ci
npm run build
npm test
```

| 命令 | 用途 |
| --- | --- |
| `npm run rebuild` | 从几何源码重建模型、光照、风洞和机位对照，再执行离线检查 |
| `npm run export` | 导出带有拆装动画的 Ferrari-F1-75.glb，并重新载入核对 |
| `npm run test:wind` | 对照 GLB 验证流线与网格间的距离和数据一致性 |
| `npm run proof` | 输出浏览器实际渲染的桌面和特写截图 |
| `node tools/sheets.cjs` | 根据 12 张实拍与对应模型生成静态对照图 |
| `node tools/demo.cjs` | 保存风洞演示的逐帧画面，后续可用 Blender 4.5 执行 `tools/encode.py` |

影棚和展示台分别在 `src/studio.js`、`src/plinth.js`。模型按部件组装，镜头与拾取在 `src/viewer.js`，讲解集中在 `src/stories.js`。GitHub Pages 从 main 分支根目录发布，修改源码后请同时更新构建产物。

## 参考与署名

- 摄影 © nabtifal，Wikimedia Commons，[CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)。本站做了裁切、等比缩放和对照排版。[每张原作及处理说明](compare/实拍资料与标定.md)。
- 方向盘参考 [Amalgam 原尺寸复刻件](https://www.amalgamcollection.com/products/ferrari-f1-75-steering-wheel)和[当季车载画面](https://sport.sky.it/formula-1/2022/05/28/f1-ferrari-leclerc-sterzo-segreti)。[BBS 轮盖资料](https://okiniiri.bbs-japan.co.jp/_ct/17576902)和 [Formula 1 法国站底板入口分析](https://www.formula1.com/en/latest/article/tech-tuesday-analysing-red-bull-and-ferraris-clever-floor-inlet-solutions.1J5fMIDq24tSE8N4qWhJ2o)用于复核相应部位。
- 影棚环境光为 Poly Haven 的 [Studio Small 09](https://polyhaven.com/a/studio_small_09)，CC0。[Three.js 许可](THREE-LICENSE.txt)。本项目为独立制作的技术展示，赛事、车队及赞助商标志归各自权利人所有。
