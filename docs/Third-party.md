# 第三方软件与许可

[web/three.js](../web/three.js) 是随站点分发的浏览器模块。以下许可声明已保留在模块开头，重新打包或分发时请一并保留。

| 组件 | 版本与来源 | 用途 |
| --- | --- | --- |
| Three.js | [r176 / npm 0.176.0](https://github.com/mrdoob/three.js/tree/r176) · [MIT 许可](https://github.com/mrdoob/three.js/blob/r176/LICENSE) | WebGL 场景渲染和 glTF 加载。打包内容包括 GLTFLoader、OrbitControls、Sky、RoomEnvironment 和 mergeGeometries。 |
| meshoptimizer | [0.18](https://github.com/zeux/meshoptimizer/tree/v0.18) · [Three.js 分发的解码器源码](https://github.com/mrdoob/three.js/blob/r176/examples/jsm/libs/meshopt_decoder.module.js) | MeshoptDecoder 通过 WebAssembly 解码已压缩的模型数据。 |

## 天气与日照

天气数据由 [Open-Meteo](https://open-meteo.com/) 提供，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。网页将天气代码、云量、风、降水等数据转换为中文标注和三维视觉效果。本站使用非商业公共接口，部署前请查看[服务条款](https://open-meteo.com/en/terms)。太阳位置与日出日落计算参考 [NOAA 太阳计算说明](https://gml.noaa.gov/grad/solcalc/calcdetails.html)。

## 随附模块中的许可原文

```text
Three.js r176
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

meshoptimizer 0.18
The MIT License

Copyright (C) 2016-2022, by Arseny Kapoulkine (arseny.kapoulkine@gmail.com)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```
