/**
 * Benchmark Example: M2 门店对话场（使用分类矢量舞台资产库 + 三层纵深 + 统一镜头容器）
 *
 * 要点：
 * 1. 直接指定 scene: '收银台前'（可选 '门前' / '前场' / '展桌前' / '收银台前' / '后场'），
 *    不再在单课脚本里手画简陋背景框。
 * 2. 店员设 depth: 'behind'，顾客设 depth: 'front'，纯白前景收银台自动完成腰部以下自然遮挡。
 * 3. camera 关键帧作用于统一镜头容器 .wm-store-camera，背景、人物、前景台面与气泡严格同步推拉。
 * 4. steps 直接透传 getSceneSteps 的结果，单源驱动气泡与口型，避免旁白误进对话气泡。
 */
function renderBenchmarkM2StoreDialogue(st, t, steps, env) {
  const { WM } = env;
  const sT = st.sceneT;
  const s1 = steps[1] || { start: 0.2, end: 4.0 };
  const s2 = steps[2] || { start: 4.1, end: 7.0 };
  const s3 = steps[3] || { start: 7.1, end: 11.5 };

  const inConfirm = sT >= s2.start && sT < s3.start;
  const inAsk = sT >= s3.start;

  return `<div class="vla-stage" style="display:flex;align-items:center;justify-content:center;height:100%;">` +
    WM.storeStage({
      scene: '收银台前',
      sceneOpts: { brandName: 'KG 酷果', lightboxTitle: 'iPhone 17 PRO' },
      camera: [
        { at: 0, scale: 1.0, tx: 0, ty: 0 },
        { at: s2.start, dur: 0.7, scale: 1.08, tx: -18, ty: -12 },
        { at: s3.start, dur: 0.7, scale: 1.02, tx: 0, ty: -4 },
      ],
      actors: [
        {
          id: 'staff_01',
          preset: 'staff_bun',
          roleLabel: '店员',
          x: 560,
          footY: 744,
          scale: 1.52,
          facing: 'right',
          depth: 'behind',
          mood: inAsk ? 'happy' : 'neutral',
          gesture: inAsk ? 'present' : 'explain',
        },
        {
          id: 'cust_01',
          preset: 'cust_casual',
          roleLabel: '顾客',
          x: 1188,
          footY: 758,
          scale: 1.52,
          facing: 'left',
          depth: 'front',
          mood: inConfirm ? 'happy' : 'neutral',
          gesture: inConfirm ? 'welcome' : 'idle',
        },
      ],
      steps,
    }, sT, { style: 'height:100%;border-radius:20px;' }) +
    `</div>`;
}
