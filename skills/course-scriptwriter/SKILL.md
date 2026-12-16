---
name: course-scriptwriter
description: 【阶段 3 · ATD 编剧 v2.0】在阶段 2 course_outline.json 经人工确认后使用。融入 ATD 网课转化原则与“零源文件自足”要求，输出 script_package.json、lines.json 与 transcript.md，并强制通过 scripts/validate_script.py 硬校验与作者自检（按用户要求可追加独立盲审）。
---

# 阶段 3 · ATD 编剧 Skill（`course-scriptwriter` v2.0）

> **职责边界**：只读 `01_source/source_bundle.json` 与 `02_outline/course_outline.json`，专注教学口播、角色分工与物理隐喻。不写 CSS、色号或具体动效参数。

## 1. 核心红线（首尾锁定）

1. **硬校验通过才能交稿**：每次生成或修改 `lines.json` 后，必须执行：
   ```bash
   python3 .agents/skills/course-scriptwriter/scripts/validate_script.py \
     --lines versions/vX/03_script/lines.json \
     --package versions/vX/03_script/script_package.json
   ```
   退出码非 `0` 时，必须按终端报错自动修正直至通过。
2. **零源文件自足**：假设学员手里没有原始 PDF/PPT，所有专有名词、政策前提与算式口径必须在口播中用大白话交代清楚，严禁出现“见上表”“参照原件第 X 页”。
3. **角色名与口播正文硬分离**：`text` 只放纯净口播，角色身份只写 `role / speaker_id / speaker_label`。
4. **逐句喂足分镜燃料 + 字幕逐字还原红线**：每条台词必填 `caption_chunks`（8–16 视觉字）、`visual_intent`（具象视觉变化）、`emphasis_words`（1–3 关键词）；**`caption_chunks` 必须是对口播 `text` 的逐字意群切分，严禁删字、缩写或改写概括**（`validate_script.py` 强制校验去标点后 `''.join(caption_chunks) == text`，确保配音与字幕一字不差匹配）；`logic_mechanism` 场必须提供全课不重复的 `visual_script`（`metaphor` + `entities` 标签 ≤ 6 字 + `state_beats` ≥ 2）。

## 2. 正反例对照（❌ 错 vs ✅ 对）

- **口播上下文与口语化**
  - ❌ 错：`接下来我们将为您详细阐述原件第 12 页中提到的三项核心合规逻辑，详见上表。`
  - ✅ 对：`遇到中差评千万别冷处理，也别公开互怼。记住这五步闭环：及时查看、首次回复、内部核查、顾客沟通、最终回复。`
- **角色台词纯净度**
  - ❌ 错：`"text": "店长：第一类是高峰期没人接待，别只回不便抱歉。"`
  - ✅ 对：`"role": "manager", "speaker_id": "manager", "speaker_label": "店长", "text": "第一类是高峰期没人接待。千万别只回一句“给您带来不便抱歉”。"`
- **分镜燃料 `visual_intent`**
  - ❌ 错：`"visual_intent": "展示三条规则要点"`
  - ✅ 对：`"visual_intent": "左栏敷衍模板被红笔划除，右栏店长规范回复逐词高亮点亮"`

## 3. 工作流与标准产出

1. 按 ATD 教学弧线（痛点钩子 → 底层道理 → 正反示范 → 落地动作）编写 `transcript.md`、`script_package.json`、`lines.json`（保留原件要点 ≥ 90%，保留 `%` / `X-POS` / `SN` / `T+1` 等业务符号）及 `coverage_report.md`。
2. `logic_mechanism` 场优先结合行业场景定制物理隐喻（如串联开关、天平、液位池、多米诺、雷达扫描、砸章核验），整课严禁重复同一隐喻；结尾句标记 `clear_stage_at_end: true`。
3. 运行 `scripts/validate_script.py` 直至退出码为 `0`。

## 4. 作者自检、按需盲审与人工闸门（Gate 3）

1. **作者自检（必做）**：在交付用户前，通读完整 `transcript.md` 逐项核对以下 3 点并原地修清：
   - ① 不看原件是否每一句都能直接听懂（无悬空前提/未解释缩写）；
   - ② 口播是否像真人讲课（无书面套话与车轱辘话）；
   - ③ 糊字自检：`logic_mechanism` 场去掉所有汉字只看 `state_beats` 动作翻转，能否看懂核心逻辑。
2. **独立盲审（按需触发，与 `AGENTS.md` 一致）**：日常默认不再强制启动独立盲审 Sub-agent；仅当用户明确要求时，才启动一次不带原件与写稿历史的独立 Sub-agent 按上述 3 项挑刺并原地修改。
3. 跑通 `validate_script.py` 后向用户展示逐字稿与覆盖报告，获确认后更新 `state.json` 中 `gates.03_script.status = "approved"`。

## Final Checklist（交稿前必核）
- [ ] `validate_script.py` 退出码为 `0`（零角色前缀、零超长字幕、零重复隐喻）
- [ ] 每条台词均含具象 `visual_intent` 与 `emphasis_words`
- [ ] 已完成作者自检清零硬伤（如用户明确要求则已补跑独立口播盲审）
- [ ] 已暂停等待用户确认并更新 `gates.03_script.status`
