# 自来水厂净水过程 · Lagoon 三维交互可视化

郊区净水厂工艺孪生：开敞水面与陆地使用 **[Humpalumps Ultra-Water](https://gelatin.games/ultrawater)**（MIT）**Lagoon** 海洋 + 岛屿；厂区 8 段工艺置于海岸平台。界面为航拍暗蓝玻璃 HUD（中文）。

在线预览：https://8vdpxdrv4c-dot.github.io/water-plant-3d/

## 如何运行

```bash
cd water-plant-3d
python3 -m http.server 5179
```

浏览器打开：`http://127.0.0.1:5179/`（需 **WebGL2**；Three.js CDN `three@0.186.1`）。

GitHub Pages 以仓库根目录发布，资源使用相对路径 `./`（base path `/water-plant-3d/`）。

## Lagoon 默认参数

| 项 | 值 |
|----|----|
| 太阳 elevation / azimuth | **52° / 205°**（Ultra-Water `views.Lagoon`） |
| 水色 preset | **tropical** |
| 海浪 | `windSpeed` 4.5、`waveScale` 0.45、`swellScale` 0.35 |

## 操作

| 操作 | 说明 |
|------|------|
| 拖拽 / 滚轮 | 轨道旋转与缩放 |
| 点击厂区 / 左侧工艺列表 | 飞向阶段并显示中文说明 |
| 键盘 `1`–`8` | 直达对应工艺段 |
| `0` / `Esc` | 回到 Lagoon 全景 |
| `T` | 开关自动巡游 |
| 自动巡游 / 全景 | 顶栏按钮 |
| 右下角 lil-gui | 流速、曝光、自动巡游 |

## Ultra-Water

见 `vendor/ultra-water/`（`ATTRIBUTION.md` + MIT）：OceanSim / OceanSurface / shoreMap / PostFX 等。渲染路径：不透明 HDR MSAA → 水面 → underwater → PostFX。

## 已知限制

- 需网络加载 CDN Three / lil-gui；GPU 需 WebGL2。
- 池内水体为增强版盆地着色器（吸收 / 焦散暗示 / 阶段清澈度），与开敞 Lagoon 海面分离。
- 无头 SwiftShader 会严重欠渲染 FFT 海面，勿以该类截图评判画质。
- 未引入 Ultra-Water 漂浮物；浪花粒子数量略减以照顾性能。

优化记录见 `OPTIMIZATION-18.md`。
