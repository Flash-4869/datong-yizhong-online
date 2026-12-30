# 博学楼、图书馆、食堂的建筑数据联动

[查看图集](https://flash-4869.github.io/datong-yizhong-online/?drawings) · [依据与范围](../PROJECT_CONTEXT.md#建筑平面图集) · [发布说明](GitHub-Pages.md)

实景、行走与矢量图读取同一套布局。改动提交后，私有工程从这份提交重建 Blender 场景 00。数据由网页源码单向流向图纸和 Blender。来源是校园模型，图纸中的尺寸仅供比对模型，不能用于施工或现场通行判断。

## 从哪里改

单位为米。网页里 X 向东，Z 向南，Y 向上。Blender 使用 (x, −z, y)。主楼教室先套用标准间，再平移到每层开间。图书馆以东门为基准。食堂的 d 从东门向西增大，v 向南增大。图纸最后一步才换算纸面比例。

| 范围 | 首先修改 | 随数据更新的内容 |
| --- | --- | --- |
| [博学楼主楼](https://flash-4869.github.io/datong-yizhong-online/?drawings=teaching&floor=2) | [教室、门窗、连廊](../web/buildings/teaching.js)和[楼层、开间与楼梯](../web/classroom-layout.js) | 五层 40 间教室与标准间详图共用门窗、讲台、桌椅和吊扇布置。检查楼梯、门洞和连廊接口。吊扇在标准间详图表达。 |
| [图书馆](https://flash-4869.github.io/datong-yizhong-online/?drawings=library&floor=2) | [圆厅、外阶、窗边和书库](../web/buildings/library.js) | 圆厅幕墙及首层投影、阅览桌椅、文献区、外阶和东门。 |
| [食堂](https://flash-4869.github.io/datong-yizhong-online/?drawings=canteen&floor=1) | [两层餐区、餐桌、楼梯、门](../web/buildings/dining.js)和[立面开间](../web/dining-shell.js) | 两层分区、桌凳和座位、楼梯高度与踏步、南门及西门详图、东门和外窗。三层仍封闭。 |
| 博学楼后楼与图书馆两翼 | [翼楼](../web/wing-plan.js)、[门厅](../web/entry-layout.js)和[通道](../web/passage-plan.js) | 复用原有分区、开口、楼梯与陈设。图纸按实际展示层号查找对应漫游层。 |

例如，改食堂圆凳的横向间距只需调整 `benchX`。实景摆放、入座点、碰撞范围、B201 和 B202 的圆凳符号及下次总装均采用新值。新开间、增层、新类型构件还要补全建模、绘制和测试规则。调整大尺寸要复核原有 GLB 外壳、门窗收边、文字避让、剖切和详图范围、总图索引及实景落点。手工修改 Blender 不会回写布局。简约模式保留独立表现。

## 本地验证和导出

使用 Node.js 22.13 或更新版本。在公开仓库根目录运行以下命令。最后一条可选，目标须为尚不存在的目录。

```sh
npm run check:buildings
npm test
npm run preflight
npm run check:buildings -- --out ../building-export
```

- [检查器](../model/buildings.mjs)直接记录制图程序换算比例前的开口、踏步、桌椅等图元，检查圆厅轮廓和上下层投影，对照可通行区、楼梯标高与可入座坐标。导出坐标保留到 0.00001 米，仅为稳定比较。输出包含 28 张 SVG、带版本和单位的 `buildings.json`。终端显示同一份数据的 SHA-256。导出文件无需提交。
- [回归测试](../tests/buildings.mjs)在隔离副本更改三栋楼数据，核对受影响的图号。另模拟只改图纸椅子坐标的错误。发布预检和正式发布均执行建筑检查。不一致时根据图号和报错坐标回查共享参数或使用它的代码。核对预计数量确实变更后再更新对应测试。
- 同次修改保持浏览器模块版本、[项目台账](../PROJECT_CONTEXT.md)和[更新日志](../web/updates.json)一致。公开发布只更新 GitHub Pages。网页按当前代码重新出图，已下载的 SVG 和 PDF 要重新导出。

## 核验私有总装

获得建模仓库权限的维护者在干净的公开提交上运行私有仓库的 `./rebuild.sh 公开仓库路径 --build`，在副本生成 00、图集和建筑数据。重开文件检查内嵌布局与源码导出是否逐字节一致，再核对实际网格的门洞、桌面、吊扇、台阶和幕墙等。确认要替换总装时用 `--apply` 重建并在验证通过后更新工程、校验和及版本指针。已有匹配工程可用 `--check` 复核。私有仓库另行记录历史并通过 Git LFS 同步。公开发布流程仅运行网页端检查，无法直接读取私有工程。
