# 授权协议与第三方/品牌素材说明

本仓库自研代码、脚本与通用规范文档采用根目录 [LICENSE](LICENSE) 中的 **PolyForm Noncommercial License 1.0.0**（源码可见，仅授权非商业用途；商业用途须另行书面授权；协议不授予商标、商号或品牌标识使用权）。以下第三方开源组件、字体、音效与酷果星创企业品牌素材沿用各自原许可或权利条款，不由 PolyForm Noncommercial 覆盖，其原有授权也不因此收窄：

- `skills/corporate-training-motion/libraries/web/`：原 code-video-director 实现，保留原 MIT 许可证及版权声明。
- `skills/corporate-training-motion/libraries/illustration/`：原 huashu-art-motion 实现，保留原 MIT 许可证及版权声明。
- 字体沿用各自许可，不由仓库通用声明覆盖；详见库内 `lib/fonts/LICENSES.md`、`OFL.txt` 和品牌字体 `assets/bookends/FONT-LICENSE.txt`。
- 示例中其他字体/绘画资产的原许可文件随对应目录保留，包括参考示范中的 ARPHICPL.TXT。
- 酷果星创 Logo、人物、业务术语、案例、R5/R8 包装与参考配乐保留现有企业用途及来源记录。本次由用户授权在公开仓库保留；公开可下载不代表第三方可冒用品牌，也不替权利方授予企业素材对外商业再授权。
- R5/R8 采用原始批准的固定背景、声音和独立标题合成。可分发背景是无损视频资源，不依赖开发者的临时帧目录；Blender 工程另行打包外部图片。来源见 `assets/bookends/packaging-provenance.json` 和 `approved-source.json`。
- `assets/sfx/kenney-interface-source`：Kenney Interface Sounds 100 个原始 OGG，CC0，保留 License.txt 与 source.json；`natural-ui-v1` 是其短切、EQ 与动作组合衍生，沿用 CC0。来源 https://kenney.nl/assets/interface-sounds 。
- `assets/sfx/teaching-native-v1`：黑罐头来源《提示音》（7888c6c8af55469792f3371251ac4f8e）与《嘟咚，提示音1》（5a04b6d43e0743f5b9b74dc3e8cb2348）。依用户于2026-10-28明确要求内置并作为新默认，保留原MP3字节、来源页、资产ID和哈希；WAV仅解码/重采样为48kHz立体声PCM16。原来源权利与条款继续适用，不据此声称CC0或授予独立素材转售权。具体记录见目录内source.json；公开的flower-native样片另获用户发布授权。
- `assets/sfx/course-editorial-v1`：精选课程编辑与语义转场音效库。`page_turn`（Mixkit #1104）、`paper_slide`（Mixkit #1530）、`wind_swoosh`（Mixkit #1461）采用 Mixkit Sound Effects Free License；`studio_forward`、`zen_wake`、`glass_snap`、`organic_focus`、`studio_step`、`minimal_notif` 源自 `romainsimon/uisfx`（MIT 许可）。目录内完整保留原 MP3、去静音与 -3.0 dB 峰值归一后的 48kHz 立体声 PCM16 WAV 及 `source.json` 来源与 SHA-256 记录；各原许可条款继续适用。
- `assets/voice/B2-reference.wav`：用户选定的 Qwen3-TTS VoiceDesign 合成参考，非真实人物身份；用于配音试听与可选参考克隆。
- `skills/corporate-training-motion/assets/voice/recommended/didi` 与 `pipi`：发布者依用户于2026-10-26的明确授权，公开这两套推荐参考WAV、对应文本与通用配置，用于本Skill的本地参考克隆；不附私人来源文件或原课程。`docs/media/voices`为同一通用文案的AI合成试听，记录实际模型与文件哈希。推荐仍可由安装者自行更换。
- Python/npm 依赖由各自包管理器从原注册表安装，沿用其许可证。Qwen3-TTS 保留官方项目链接，模型由安装器下载到使用者本地，不放入仓库或ZIP；可选 Remotion 保留为单独原型，使用者须自行核对适用许可。

本仓库没有为所有企业与第三方素材另行授予统一许可。各来源文件的许可证和企业内部用途说明继续适用。

## 5.7.0 visual libraries

Lucide 0.468.0: 30 SVG icons, ISC. Original LICENSE and exact source/hash are under `skills/corporate-training-motion/assets/open-source/lucide/`.

Kenney Furniture Kit 2.0: selected furniture fixtures only, 36 isometric PNGs and 9 GLB models, CC0. Original license and source archive SHA-256 are under `skills/corporate-training-motion/assets/open-source/kenney-furniture/`. Electronic merchandise from other brands is not bundled.

The 24 art-direction recipes are original code adaptations informed by linked official portfolios. Links do not grant rights to third-party videos, music, artwork or characters. Open Peeps and Rough.js are documented extension options; their full libraries are not bundled. unDraw artwork is not bundled. User retail photos and local derivatives stay private. Apple-family drawings and the four Blender material scenes are independently authored teaching illustrations, not Apple image files, exact specifications or teardown CAD. Same-source surface processing preserves existing authorized company characters and does not create a new identity.

- DSH 插件的 `zod` 4.4.3 依赖使用 MIT 许可，Copyright (c) 2025 Colin McDonnell；由包管理器安装，原 LICENSE 随依赖保留。用于原生事件状态校验。
