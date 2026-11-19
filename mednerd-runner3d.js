/* ============================================================================
   MEDNERD RUNNER 3D — STANDALONE PLUGIN FOR MEDNERD AI PLATFORM
   Tired Stitch 3D + Quiz Gates + Dual Theme (Beige #fdfbf7 / Dark #0b1120)
   ============================================================================ */
(function () {
  'use strict';
  if (window.MEDNERD_RUNNER3D_LOADED) return;
  window.MEDNERD_RUNNER3D_LOADED = true;

  const byId = id => document.getElementById(id);
  const isEnLang = () => typeof LANG !== 'undefined' && LANG === 'en';
  const esc = s =>
    typeof escapeHtml === 'function'
      ? escapeHtml(String(s ?? ''))
      : String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function extractJsonFlexible(rawText) {
    const str = String(rawText || '').trim();
    const fence = str.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fence ? fence[1].trim() : str;
    const firstObj = candidate.indexOf('{');
    const firstArr = candidate.indexOf('[');
    let start = -1, end = -1;
    if (firstArr !== -1 && (firstObj === -1 || firstArr < firstObj)) {
      start = firstArr;
      end = candidate.lastIndexOf(']');
    } else if (firstObj !== -1) {
      start = firstObj;
      end = candidate.lastIndexOf('}');
    }
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error(isEnLang() ? 'Invalid JSON format.' : 'تعذر قراءة مصفوفة JSON بشكل صحيح.');
  }

  /* --- حقن تنسيقات CSS الخاصة باللعبة بهوية MEDNERD (بيج + ليلي) --- */
  const styleEl = document.createElement('style');
  styleEl.id = 'mednerd-runner3d-styles';
  styleEl.textContent = `
    .mr3d-wrap {
      position: relative; width: 100%; height: 620px; border-radius: 18px; overflow: hidden;
      border: 2px solid #0e7490; background: #fdfbf7; user-select: none; touch-action: none;
      font-family: 'Cairo', Inter, sans-serif; box-shadow: 0 14px 34px rgba(15,23,42,0.12);
    }
    .mr3d-wrap.theme-dark { background: #0b1120; border-color: #38bdf8; }
    .mr3d-canvas-host { position: absolute; inset: 0; width: 100%; height: 100%; }

    .mr3d-hud-top {
      position: absolute; top: 12px; left: 12px; right: 12px; z-index: 15;
      display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; pointer-events: none;
    }
    .mr3d-hud-group { display: flex; gap: 7px; align-items: center; flex-wrap: wrap; pointer-events: auto; }
    .mr3d-pill {
      padding: 6px 12px; border-radius: 999px; font-weight: 800; font-size: 13px;
      background: rgba(253,251,247,0.94); color: #0f172a; border: 1.5px solid #0e7490;
      box-shadow: 0 6px 16px rgba(15,23,42,0.14); display: inline-flex; align-items: center; gap: 6px;
      backdrop-filter: blur(8px);
    }
    .mr3d-wrap.theme-dark .mr3d-pill { background: rgba(15,23,42,0.9); color: #f8fafc; border-color: #38bdf8; }
    .mr3d-btn-icon {
      padding: 6px 11px; border-radius: 999px; border: 1.5px solid #0e7490; background: #fdfbf7;
      color: #0e7490; font-weight: 800; font-size: 12px; cursor: pointer; font-family: inherit;
      display: inline-flex; align-items: center; gap: 5px; transition: transform .15s ease;
    }
    .mr3d-btn-icon:active { transform: scale(0.95); }
    .mr3d-wrap.theme-dark .mr3d-btn-icon { background: #0f172a; color: #38bdf8; border-color: #38bdf8; }

    /* بطاقة السؤال العلوية عالية التباين */
    .mr3d-q-banner {
      position: absolute; top: 62px; left: 50%; transform: translate(-50%, -150%); opacity: 0;
      width: min(94%, 720px); z-index: 18; padding: 14px 18px; border-radius: 16px;
      background: rgba(253,251,247,0.97); color: #0f172a; border: 2px solid #0e7490;
      box-shadow: 0 14px 36px rgba(15,23,42,0.22); transition: transform 0.34s cubic-bezier(0.22,1,0.36,1), opacity 0.25s ease;
      text-align: center; pointer-events: none;
    }
    .mr3d-wrap.theme-dark .mr3d-q-banner { background: rgba(8,18,28,0.96); color: #ffffff; border-color: #38bdf8; }
    .mr3d-q-banner.visible { transform: translate(-50%, 0); opacity: 1; }
    .mr3d-q-meta { font-size: 11.5px; font-weight: 900; color: #0e7490; display: flex; justify-content: center; gap: 8px; align-items: center; }
    .mr3d-wrap.theme-dark .mr3d-q-meta { color: #38bdf8; }
    .mr3d-q-text { font-size: clamp(14.5px, 1.9vw, 19px); font-weight: 800; line-height: 1.5; margin: 4px 0 0; }

    /* شريط الخيارات السفلي (dir=ltr ليطابق المسارات الفيزيائية يسار/وسط/يمين بدقة 100%) */
    .mr3d-ans-bar {
      position: absolute; bottom: 14px; left: 50%; transform: translate(-50%, 150%); opacity: 0;
      width: min(96%, 800px); z-index: 18; display: grid; grid-template-columns: repeat(3, 1fr);
      gap: 10px; direction: ltr; transition: transform 0.34s cubic-bezier(0.22,1,0.36,1), opacity 0.25s ease;
    }
    .mr3d-ans-bar.visible { transform: translate(-50%, 0); opacity: 1; }
    .mr3d-ans-card {
      direction: rtl; background: rgba(253,251,247,0.97); color: #0f172a;
      border: 2px solid rgba(14,116,144,0.32); border-radius: 14px; padding: 10px 12px;
      text-align: center; cursor: pointer; transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
      box-shadow: 0 8px 20px rgba(15,23,42,0.16); display: flex; flex-direction: column; gap: 5px; font-family: inherit;
    }
    .mr3d-wrap.theme-dark .mr3d-ans-card { background: rgba(15,23,42,0.95); color: #ffffff; border-color: rgba(148,163,184,0.3); }
    .mr3d-ans-card.active-teal  { border-color: #0e7490; background: #e0f2fe; transform: translateY(-6px); box-shadow: 0 12px 24px rgba(14,116,144,0.38); }
    .mr3d-ans-card.active-amber { border-color: #C06A23; background: #fef3c7; transform: translateY(-6px); box-shadow: 0 12px 24px rgba(192,106,35,0.38); }
    .mr3d-ans-card.active-green { border-color: #14532d; background: #dcfce7; transform: translateY(-6px); box-shadow: 0 12px 24px rgba(20,83,45,0.38); }
    .mr3d-wrap.theme-dark .mr3d-ans-card.active-teal  { background: rgba(14,116,144,0.36); border-color: #38bdf8; }
    .mr3d-wrap.theme-dark .mr3d-ans-card.active-amber { background: rgba(192,106,35,0.36); border-color: #fbbf24; }
    .mr3d-wrap.theme-dark .mr3d-ans-card.active-green { background: rgba(20,83,45,0.46); border-color: #4ade80; }
    .mr3d-ans-head { font-size: 11.5px; font-weight: 900; display: flex; justify-content: space-between; align-items: center; }
    .mr3d-ans-tag { font-size: 10px; padding: 2px 7px; border-radius: 999px; background: rgba(15,23,42,0.1); }
    .mr3d-wrap.theme-dark .mr3d-ans-tag { background: rgba(255,255,255,0.14); }
    .mr3d-ans-body { font-size: clamp(12.5px, 1.45vw, 15px); font-weight: 800; line-height: 1.38; word-break: break-word; }

    .mr3d-toast {
      position: absolute; top: 46%; left: 50%; transform: translate(-50%, -50%) scale(0.92);
      z-index: 22; padding: 12px 22px; border-radius: 14px; font-weight: 900; font-size: 15.5px;
      color: #fff; pointer-events: none; opacity: 0; transition: all 0.2s ease; text-align: center;
      box-shadow: 0 12px 28px rgba(0,0,0,0.3); max-width: 90%;
    }
    .mr3d-toast.show { opacity: 1; transform: translate(-50%, -50%) scale(1); }

    .mr3d-overlay {
      position: absolute; inset: 0; z-index: 25; background: rgba(253,251,247,0.95); color: #0f172a;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 22px; text-align: center; overflow-y: auto;
    }
    .mr3d-wrap.theme-dark .mr3d-overlay { background: rgba(11,17,32,0.95); color: #f8fafc; }
    @media (max-width: 640px) {
      .mr3d-wrap { height: 560px; }
      .mr3d-ans-bar { gap: 6px; bottom: 10px; }
      .mr3d-ans-card { padding: 8px 6px; }
    }
  `;
  document.head.appendChild(styleEl);

  /* --- محرك المؤثرات الصوتية الخفيف (Web Audio API) --- */
  const Sfx = {
    ctx: null,
    muted: false,
    play(type) {
      if (this.muted) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        if (type === 'coin') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.exponentialRampToValueAtTime(1320, now + 0.11);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.start(now); osc.stop(now + 0.14);
        } else if (type === 'jump') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(240, now);
          osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.start(now); osc.stop(now + 0.15);
        } else if (type === 'correct') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.setValueAtTime(659.25, now + 0.09);
          osc.frequency.setValueAtTime(783.99, now + 0.18);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
          osc.start(now); osc.stop(now + 0.35);
        } else if (type === 'wrong') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(210, now);
          osc.frequency.linearRampToValueAtTime(115, now + 0.25);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.start(now); osc.stop(now + 0.28);
        }
      } catch (_) {}
    }
  };

  /* --- تحميل Three.js عبر محمّل المنصة أو احتياطياً --- */
  function ensureThree() {
    if (window.MEDNERD_EXT && window.MEDNERD_EXT.MedDependencyLoader && window.MEDNERD_EXT.MedDependencyLoader.ensureThreeJS) {
      return window.MEDNERD_EXT.MedDependencyLoader.ensureThreeJS();
    }
    if (window.THREE) return Promise.resolve(true);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
      s.onload = () => resolve(true);
      s.onerror = () => reject(new Error('تعذر تحميل مكتبة Three.js'));
      document.head.appendChild(s);
    });
  }

  /* ==========================================================================
     وحدة اللعبة الأساسية: MedRunner3D
     ========================================================================== */
  const MedRunner3D = {
    LANE_X: [-2.5, 0.0, 2.5],
    GATE_CYCLE: 100,
    SAFETY_ZONE: 25,
    REVEAL_DIST: 70,
    SLOWMO_DIST: 52,
    SPEEDS: { slow: 18, medium: 24, fast: 30 },

    SAMPLE_QUESTIONS: [
      {
        id: 1,
        question: 'ما هو العصب المسؤول عن تعصيب الحجاب الحاجز؟',
        options: [
          { text: 'العصب الحجابي (Phrenic)', isCorrect: true },
          { text: 'العصب المبهم (Vagus)', isCorrect: false },
          { text: 'العصب الوربي (Intercostal)', isCorrect: false }
        ]
      },
      {
        id: 2,
        question: 'أي شريان يروي العقدة الجيبية الأذينية (SA Node) في أغلب البشر؟',
        options: [
          { text: 'الشريان الإكليلي الأيمن (RCA)', isCorrect: true },
          { text: 'الأمامي النازل (LAD)', isCorrect: false },
          { text: 'المنعطف الأيسر (LCx)', isCorrect: false }
        ]
      },
      {
        id: 3,
        question: 'ما هو الدواء الخط الأول في علاج الصدمة التأقية (Anaphylaxis)؟',
        options: [
          { text: 'الهيدروكورتيزون الوريدي', isCorrect: false },
          { text: 'الأدرينالين العضلي (IM Epinephrine)', isCorrect: true },
          { text: 'مضادات الهيستامين الوريدية', isCorrect: false }
        ]
      },
      {
        id: 4,
        question: 'ما هو موقع العمل الرئيسي لمدرات العروة (Loop Diuretics) في النفرون؟',
        options: [
          { text: 'الأنبوب القريب (PCT)', isCorrect: false },
          { text: 'الأنبوب البعيد (DCT)', isCorrect: false },
          { text: 'الطرف الصاعد الثخين لعروة هنلي', isCorrect: true }
        ]
      },
      {
        id: 5,
        question: 'ارتفاع الكالسيوم مع انخفاض الفوسفات وارتفاع PTH يشير غالباً إلى:',
        options: [
          { text: 'فرط نشاط جارات الدرق الأولي', isCorrect: true },
          { text: 'قصور جارات الدرق', isCorrect: false },
          { text: 'عوز فيتامين D الشديد', isCorrect: false }
        ]
      },
      {
        id: 6,
        question: 'أي من الأجسام المضادة التالية يعبر المشيمة ويمنح الجنين مناعة منفعلة؟',
        options: [
          { text: 'IgM', isCorrect: false },
          { text: 'IgG', isCorrect: true },
          { text: 'IgA', isCorrect: false }
        ]
      }
    ],

    state: {
      theme: 'beige',
      running: false,
      paused: false,
      finished: false,
      baseSpeed: 24,
      currentSpeed: 24,
      hearts: 3,
      score: 0,
      distance: 0,
      nextGateAt: 100,
      lane: 0,
      playerY: 0,
      velY: 0,
      isJumping: false,
      shakeTimer: 0,
      topicName: 'MEDNERD Medical Quiz',
      questions: [],
      qIndex: 0,
      correctCount: 0,
      wrongLog: [],
      renderer: null,
      scene: null,
      camera: null,
      animId: null,
      lastTime: 0,
      playerGroup: null,
      leftLeg: null,
      rightLeg: null,
      leftArm: null,
      rightArm: null,
      leftEar: null,
      rightEar: null,
      sweatDrop: null,
      deskMat: null,
      railMat: null,
      ambLight: null,
      dirLight: null,
      obstacles: [],
      coins: [],
      decor: [],
      confetti: [],
      activeGate: null,
      gateResolved: false,
      spawnCooldown: 0,
      badgeTexCache: {},
      keyHandler: null,
      resizeHandler: null
    },

    cleanup() {
      this.state.running = false;
      if (this.state.animId) { cancelAnimationFrame(this.state.animId); this.state.animId = null; }
      if (this.state.keyHandler) { window.removeEventListener('keydown', this.state.keyHandler); this.state.keyHandler = null; }
      if (this.state.resizeHandler) { window.removeEventListener('resize', this.state.resizeHandler); this.state.resizeHandler = null; }
      if (this.state.renderer) {
        try { this.state.renderer.dispose(); } catch (_) {}
        this.state.renderer = null;
      }
      this.state.obstacles = [];
      this.state.coins = [];
      this.state.decor = [];
      this.state.confetti = [];
      this.state.activeGate = null;
    },

    normalizeQuestions(rawList) {
      if (!Array.isArray(rawList)) return [];
      return rawList
        .filter(q => q && q.question && Array.isArray(q.options) && q.options.length >= 2)
        .map((q, idx) => {
          const opts = q.options.slice(0, 3).map(o =>
            typeof o === 'string' ? { text: o, isCorrect: false } : { text: String(o.text || ''), isCorrect: !!o.isCorrect }
          );
          while (opts.length < 3) opts.push({ text: '—', isCorrect: false });
          if (!opts.some(o => o.isCorrect)) opts[0].isCorrect = true;
          for (let i = opts.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [opts[i], opts[j]] = [opts[j], opts[i]];
          }
          return { id: q.id || (idx + 1), question: String(q.question), options: opts };
        });
    },

    async run() {
      if (typeof APP_STATE !== 'undefined' && APP_STATE.isRequestInFlight) return;
      this.cleanup();

      const mode = (byId('mr_mode') && byId('mr_mode').value) || 'quick';
      const speedKey = (byId('mr_speed') && byId('mr_speed').value) || 'medium';
      const count = Math.min(Math.max(parseInt((byId('mr_count') && byId('mr_count').value) || '6', 10), 3), 15);
      const themeInit = (byId('mr_theme') && byId('mr_theme').value) || 'beige';
      const textInp = (byId('mr_text') && byId('mr_text').value.trim()) || '';
      const pdfInp = byId('mr_pdf');

      this.state.baseSpeed = this.SPEEDS[speedKey] || 24;
      this.state.theme = themeInit;

      let questions = [];
      let topicName = 'MEDNERD Quick Medical Run';

      const setLoading = (flag, msg) => {
        if (typeof setToolLoadingState === 'function') setToolLoadingState(flag, msg);
      };
      const showError = msg => {
        if (typeof renderToolError === 'function') renderToolError(msg, () => this.run());
        else alert(msg);
      };

      try {
        if (mode === 'json') {
          if (!textInp) { showError('يرجى لصق مصفوفة JSON للأسئلة في الحقل النصي.'); return; }
          const parsed = extractJsonFlexible(textInp);
          const list = Array.isArray(parsed) ? parsed : (parsed.questions || []);
          questions = this.normalizeQuestions(list);
          topicName = 'Custom JSON Quiz';
          if (!questions.length) throw new Error('لم يتم العثور على أسئلة صالحة داخل JSON.');
        } else if (mode === 'ai') {
          let sourceText = textInp;
          if (pdfInp && pdfInp.files && pdfInp.files[0]) {
            setLoading(true, 'جارٍ استخراج نص محاضرة الـ PDF...');
            const loader = window.MEDNERD_EXT && window.MEDNERD_EXT.MedDependencyLoader;
            if (!loader || !loader.extractTextFromPdfFile) {
              throw new Error('محمّل ملفات PDF غير متاح.');
            }
            const pdfText = await loader.extractTextFromPdfFile(pdfInp.files[0], 15);
            sourceText = (pdfText.slice(0, 12000) + '\n\n' + sourceText).trim();
            topicName = pdfInp.files[0].name.replace(/\.pdf$/i, '');
          } else if (textInp) {
            topicName = textInp.slice(0, 48);
          }

          if (!sourceText) {
            setLoading(false);
            showError('يرجى رفع ملف محاضرة PDF أو لصق النص/الموضوع الطبي أولاً.');
            return;
          }

          setLoading(true, 'جارٍ تحويل المحاضرة إلى بوابات أسئلة MCQ...');
          const sysPrompt = `أنشئ (${count}) أسئلة اختيار من متعدد طبية (3 خيارات فقط لكل سؤال: خيار واحد صحيح وخياران خاطئان) بصيغة JSON فقط بهذا الهيكل القياسي:
[
  {
    "id": 1,
    "question": "نص السؤال الطبي المختصر والواضح",
    "options": [
      { "text": "خيار موجز 1", "isCorrect": true },
      { "text": "خيار موجز 2", "isCorrect": false },
      { "text": "خيار موجز 3", "isCorrect": false }
    ]
  }
]
اجعل كل خيار قصيراً (2 إلى 6 كلمات) ليسهل قراءته بسرعة أثناء الجري.`;

          const safeRules = typeof SAFE_RULES !== 'undefined' ? SAFE_RULES : '';
          const raw = await callGeminiAPI({
            systemInstruction: sysPrompt + safeRules,
            contents: [{ role: 'user', parts: [{ text: sourceText }] }]
          });
          const parsed = extractJsonFlexible(raw);
          questions = this.normalizeQuestions(Array.isArray(parsed) ? parsed : (parsed.questions || []));
          if (!questions.length) throw new Error('لم يتم توليد أسئلة صالحة، حاول مجدداً.');
        } else {
          questions = this.normalizeQuestions(this.SAMPLE_QUESTIONS);
        }

        setLoading(true, 'جارٍ تهيئة عالم Three.js ثلاثي الأبعاد...');
        await ensureThree();
        this.state.questions = questions;
        this.state.topicName = topicName;
        this.mountStage();
        this.initThreeScene();
        this.startNewRun();
      } catch (e) {
        showError(e.message || 'حدث خطأ أثناء تشغيل اللعبة.');
      } finally {
        setLoading(false);
      }
    },

    mountStage() {
      const c = byId('toolOutputContainer');
      if (!c) return;
      const isDark = this.state.theme === 'dark';

      c.innerHTML = `
        <div class="ai-output-box" style="padding:12px;" data-notr="1">
          <div id="mr3dWrap" class="mr3d-wrap ${isDark ? 'theme-dark' : ''}">
            <div id="mr3dCanvasHost" class="mr3d-canvas-host"></div>

            <div class="mr3d-hud-top">
              <div class="mr3d-hud-group">
                <span id="mr3dHearts" class="mr3d-pill" style="color:#dc2626;"><i class="fa-solid fa-heart"></i> 3</span>
                <span id="mr3dScore" class="mr3d-pill"><i class="fa-solid fa-star" style="color:#C06A23;"></i> 0</span>
                <span id="mr3dProgress" class="mr3d-pill"><i class="fa-solid fa-flag"></i> 1/${this.state.questions.length}</span>
              </div>
              <div class="mr3d-hud-group">
                <button type="button" id="mr3dThemeBtn" class="mr3d-btn-icon" onclick="window.MEDNERD_EXT.MedRunner3D.toggleTheme()">
                  <i class="fa-solid ${isDark ? 'fa-sun' : 'fa-moon'}"></i> ${isDark ? 'ثيم بيج' : 'وضع ليلي'}
                </button>
                <button type="button" id="mr3dSoundBtn" class="mr3d-btn-icon" onclick="window.MEDNERD_EXT.MedRunner3D.toggleMute()">
                  <i class="fa-solid ${Sfx.muted ? 'fa-volume-xmark' : 'fa-volume-high'}"></i>
                </button>
                <button type="button" id="mr3dPauseBtn" class="mr3d-btn-icon" onclick="window.MEDNERD_EXT.MedRunner3D.togglePause()">
                  <i class="fa-solid fa-pause"></i>
                </button>
                <button type="button" class="mr3d-btn-icon" onclick="window.MEDNERD_EXT.MedRunner3D.jump()">
                  <i class="fa-solid fa-arrow-up"></i> قفز
                </button>
              </div>
            </div>

            <div id="mr3dQBanner" class="mr3d-q-banner">
              <div class="mr3d-q-meta" id="mr3dQMeta"></div>
              <div class="mr3d-q-text" id="mr3dQText"></div>
            </div>

            <div id="mr3dToast" class="mr3d-toast"></div>

            <div id="mr3dAnsBar" class="mr3d-ans-bar">
              <button type="button" id="mr3dCard0" class="mr3d-ans-card" onclick="window.MEDNERD_EXT.MedRunner3D.setLane(-1)">
                <div class="mr3d-ans-head"><span style="color:#0e7490;">أ • يسار</span><span id="mr3dTag0" class="mr3d-ans-tag"></span></div>
                <div class="mr3d-ans-body" id="mr3dOpt0"></div>
              </button>
              <button type="button" id="mr3dCard1" class="mr3d-ans-card" onclick="window.MEDNERD_EXT.MedRunner3D.setLane(0)">
                <div class="mr3d-ans-head"><span style="color:#C06A23;">ب • وسط</span><span id="mr3dTag1" class="mr3d-ans-tag"></span></div>
                <div class="mr3d-ans-body" id="mr3dOpt1"></div>
              </button>
              <button type="button" id="mr3dCard2" class="mr3d-ans-card" onclick="window.MEDNERD_EXT.MedRunner3D.setLane(1)">
                <div class="mr3d-ans-head"><span style="color:#14532d;">ج • يمين</span><span id="mr3dTag2" class="mr3d-ans-tag"></span></div>
                <div class="mr3d-ans-body" id="mr3dOpt2"></div>
              </button>
            </div>

            <div id="mr3dOverlay" class="mr3d-overlay" style="display:none;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px;color:var(--muted-text);flex-wrap:wrap;gap:6px;">
            <span>التحكم: الأسهم أو <b>A / D</b> للتنقل • <b>Space / W</b> للقفز • السحب باللمس أو النقر المباشر على بطاقة الإجابة</span>
            <span style="font-weight:800;color:#0e7490;">MEDNERD Runner 3D</span>
          </div>
        </div>`;

      this.bindControls();
    },

    bindControls() {
      const wrap = byId('mr3dWrap');
      let touchX = 0, touchY = 0;
      if (wrap) {
        wrap.addEventListener('touchstart', e => {
          if (e.touches && e.touches[0]) {
            touchX = e.touches[0].clientX;
            touchY = e.touches[0].clientY;
          }
        }, { passive: true });
        wrap.addEventListener('touchend', e => {
          if (!e.changedTouches || !e.changedTouches[0]) return;
          const dx = e.changedTouches[0].clientX - touchX;
          const dy = e.changedTouches[0].clientY - touchY;
          if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
            this.moveLane(dx > 0 ? 1 : -1);
          } else if (dy < -35) {
            this.jump();
          }
        }, { passive: true });
      }

      this.state.keyHandler = e => {
        if (!this.state.running || this.state.paused) return;
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') { e.preventDefault(); this.moveLane(-1); }
        else if (k === 'arrowright' || k === 'd') { e.preventDefault(); this.moveLane(1); }
        else if (k === 'arrowup' || k === 'w' || k === ' ') { e.preventDefault(); this.jump(); }
      };
      window.addEventListener('keydown', this.state.keyHandler);
    },

    initThreeScene() {
      const THREE = window.THREE;
      const host = byId('mr3dCanvasHost');
      if (!THREE || !host) return;
      const w = host.clientWidth || 800;
      const h = host.clientHeight || 600;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 180);
      camera.position.set(0, 4.7, 8.4);
      camera.lookAt(0, 1.5, -14);

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      host.innerHTML = '';
      host.appendChild(renderer.domElement);

      const ambLight = new THREE.AmbientLight(0xffffff, 0.85);
      scene.add(ambLight);
      const dirLight = new THREE.DirectionalLight(0xfff7ed, 0.95);
      dirLight.position.set(8, 16, 10);
      scene.add(dirLight);

      // مسار طاولة الدراسة (3 حارات)
      const deskMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.78 });
      const desk = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.5, 220), deskMat);
      desk.position.set(0, -0.25, -90);
      scene.add(desk);

      // خطوط فصل الحارات
      const lineMat = new THREE.MeshBasicMaterial({ color: 0x0e7490 });
      [-1.25, 1.25].forEach(lx => {
        const line = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 220), lineMat);
        line.position.set(lx, 0.02, -90);
        scene.add(line);
      });

      // حواف المسار الجانبية
      const railMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.6 });
      [-4.7, 4.7].forEach(rx => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.52, 220), railMat);
        rail.position.set(rx, 0.25, -90);
        scene.add(rail);
      });

      // ديكورات مكتبية متحركة على الجانبين (أكوام كتب طبية وأكواب قهوة) — Object Pool
      const decorPool = [];
      const bookColors = [0x0e7490, 0x14532d, 0xC06A23, 0x1A7398];
      for (let i = 0; i < 14; i++) {
        const dg = new THREE.Group();
        const b1 = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 0.45, 1.8),
          new THREE.MeshStandardMaterial({ color: bookColors[i % bookColors.length], roughness: 0.6 })
        );
        b1.position.y = 0.22;
        const b2 = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 0.38, 1.6),
          new THREE.MeshStandardMaterial({ color: bookColors[(i + 1) % bookColors.length], roughness: 0.6 })
        );
        b2.position.y = 0.63;
        b2.rotation.y = 0.15;
        dg.add(b1, b2);
        const side = i % 2 === 0 ? -6.3 : 6.3;
        dg.position.set(side, 0, -i * 11);
        scene.add(dg);
        decorPool.push(dg);
      }

      // شخصية ستتش التعبان
      const stitch = this.buildTiredStitch(THREE);
      scene.add(stitch);

      // Object Pool للعوائق المكتبية (مسطرة، كتاب، ممحاة)
      const obsPool = [];
      const obsGeos = [
        new THREE.BoxGeometry(1.75, 0.52, 0.42),
        new THREE.BoxGeometry(1.25, 0.68, 0.85),
        new THREE.BoxGeometry(1.1, 0.5, 0.65)
      ];
      const obsColors = [0xC06A23, 0x0e7490, 0xbe123c];
      for (let i = 0; i < 10; i++) {
        const mesh = new THREE.Mesh(
          obsGeos[i % obsGeos.length],
          new THREE.MeshStandardMaterial({ color: obsColors[i % obsColors.length], roughness: 0.5 })
        );
        mesh.visible = false;
        scene.add(mesh);
        obsPool.push({ mesh, active: false, lane: 0, z: -120 });
      }

      // Object Pool للعملات الذهبية (+10)
      const coinPool = [];
      const coinGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 16);
      const coinMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.55, roughness: 0.25 });
      for (let i = 0; i < 12; i++) {
        const cm = new THREE.Mesh(coinGeo, coinMat);
        cm.rotation.x = Math.PI / 2;
        cm.visible = false;
        scene.add(cm);
        coinPool.push({ mesh: cm, active: false, lane: 0, z: -120 });
      }

      this.state.scene = scene;
      this.state.camera = camera;
      this.state.renderer = renderer;
      this.state.deskMat = deskMat;
      this.state.railMat = railMat;
      this.state.ambLight = ambLight;
      this.state.dirLight = dirLight;
      this.state.playerGroup = stitch;
      this.state.obstacles = obsPool;
      this.state.coins = coinPool;
      this.state.decor = decorPool;

      this.applyThemeToScene();

      this.state.resizeHandler = () => {
        if (!this.state.renderer || !this.state.camera) return;
        const nh = byId('mr3dCanvasHost');
        if (!nh) return;
        const nw = nh.clientWidth || 800, nht = nh.clientHeight || 600;
        this.state.camera.aspect = nw / nht;
        this.state.camera.updateProjectionMatrix();
        this.state.renderer.setSize(nw, nht);
      };
      window.addEventListener('resize', this.state.resizeHandler);
    },

    buildTiredStitch(THREE) {
      const g = new THREE.Group();
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });
      const lightBlueMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.65 });
      const coatMat = new THREE.MeshStandardMaterial({ color: 0xfdfbf7, roughness: 0.5 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
      const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6 });
      const sweatMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 });

      // الجسم بالمعطف الطبي الأبيض
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.62), coatMat);
      torso.position.y = 1.05;
      g.add(torso);

      // سماعة الطبيب حول الرقبة
      const steth = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 22, Math.PI), darkMat);
      steth.rotation.x = Math.PI / 2;
      steth.position.set(0, 1.54, 0.14);
      g.add(steth);

      // الرأس الأزرق
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 18, 18), blueMat);
      head.position.set(0, 1.86, 0.05);
      g.add(head);

      // هالات التعب والعينان نصف المغلقتين (مرئيتان عند الدوران أو الجانب)
      const eyeGeo = new THREE.SphereGeometry(0.11, 10, 10);
      [-0.17, 0.17].forEach(ex => {
        const eye = new THREE.Mesh(eyeGeo, darkMat);
        eye.position.set(ex, 1.9, 0.45);
        g.add(eye);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.06), lightBlueMat);
        lid.position.set(ex, 1.97, 0.49);
        g.add(lid);
      });

      // قطرة عرق تعكس التعب
      const sweat = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), sweatMat);
      sweat.scale.set(0.75, 1.35, 0.75);
      sweat.position.set(0.42, 2.08, 0.22);
      g.add(sweat);

      // الأذنان الطويلتان المتدليتان للأسفل
      const earGeo = new THREE.BoxGeometry(0.22, 0.78, 0.1);
      const lEar = new THREE.Mesh(earGeo, blueMat);
      lEar.position.set(-0.58, 1.72, 0);
      lEar.rotation.z = 0.72;
      g.add(lEar);
      const rEar = new THREE.Mesh(earGeo, blueMat);
      rEar.position.set(0.58, 1.72, 0);
      rEar.rotation.z = -0.72;
      g.add(rEar);

      const innerEar = new THREE.BoxGeometry(0.12, 0.52, 0.04);
      const li = new THREE.Mesh(innerEar, pinkMat); li.position.z = 0.05; lEar.add(li);
      const ri = new THREE.Mesh(innerEar, pinkMat); ri.position.z = 0.05; rEar.add(ri);

      // الذراعان المتدليتان بتعب
      const armGeo = new THREE.BoxGeometry(0.2, 0.62, 0.22);
      const lArm = new THREE.Mesh(armGeo, coatMat); lArm.position.set(-0.6, 1.05, 0); g.add(lArm);
      const rArm = new THREE.Mesh(armGeo, coatMat); rArm.position.set(0.6, 1.05, 0); g.add(rArm);

      // الأرجل المتحركة
      const legGeo = new THREE.BoxGeometry(0.26, 0.6, 0.28);
      const lLeg = new THREE.Mesh(legGeo, blueMat); lLeg.position.set(-0.24, 0.3, 0); g.add(lLeg);
      const rLeg = new THREE.Mesh(legGeo, blueMat); rLeg.position.set(0.24, 0.3, 0); g.add(rLeg);

      // انحناءة خفيفة للأمام (وضعية جري منهك)
      g.rotation.x = 0.16;
      this.state.leftLeg = lLeg;
      this.state.rightLeg = rLeg;
      this.state.leftArm = lArm;
      this.state.rightArm = rArm;
      this.state.leftEar = lEar;
      this.state.rightEar = rEar;
      this.state.sweatDrop = sweat;
      return g;
    },

    applyThemeToScene() {
      const THREE = window.THREE;
      if (!THREE || !this.state.scene) return;
      const isDark = this.state.theme === 'dark';
      const bgHex = isDark ? 0x0b1120 : 0xfdfbf7;
      this.state.scene.background = new THREE.Color(bgHex);
      this.state.scene.fog = new THREE.Fog(bgHex, 38, 128);
      if (this.state.deskMat) this.state.deskMat.color.setHex(isDark ? 0x1e293b : 0xe7dfd1);
      if (this.state.railMat) this.state.railMat.color.setHex(isDark ? 0x0e7490 : 0x14532d);
      if (this.state.ambLight) this.state.ambLight.intensity = isDark ? 0.58 : 0.9;
      if (this.state.dirLight) this.state.dirLight.intensity = isDark ? 0.85 : 1.05;
    },

    toggleTheme() {
      this.state.theme = this.state.theme === 'beige' ? 'dark' : 'beige';
      const isDark = this.state.theme === 'dark';
      byId('mr3dWrap')?.classList.toggle('theme-dark', isDark);
      const btn = byId('mr3dThemeBtn');
      if (btn) btn.innerHTML = `<i class="fa-solid ${isDark ? 'fa-sun' : 'fa-moon'}"></i> ${isDark ? 'ثيم بيج' : 'وضع ليلي'}`;
      this.applyThemeToScene();
    },

    toggleMute() {
      Sfx.muted = !Sfx.muted;
      const btn = byId('mr3dSoundBtn');
      if (btn) btn.innerHTML = `<i class="fa-solid ${Sfx.muted ? 'fa-volume-xmark' : 'fa-volume-high'}"></i>`;
    },

    togglePause() {
      if (this.state.finished) return;
      this.state.paused = !this.state.paused;
      const btn = byId('mr3dPauseBtn');
      if (btn) btn.innerHTML = `<i class="fa-solid ${this.state.paused ? 'fa-play' : 'fa-pause'}"></i>`;
      if (!this.state.paused) this.state.lastTime = performance.now();
    },

    moveLane(delta) {
      this.setLane(Math.max(-1, Math.min(1, this.state.lane + delta)));
    },

    setLane(newLane) {
      this.state.lane = Math.max(-1, Math.min(1, newLane));
      this.highlightActiveAnswerCard();
    },

    jump() {
      if (!this.state.isJumping && this.state.running && !this.state.paused) {
        this.state.isJumping = true;
        this.state.velY = 13.8;
        Sfx.play('jump');
      }
    },

    getBadgeTexture(letter, bgHex) {
      const key = letter + '_' + bgHex;
      if (this.state.badgeTexCache[key]) return this.state.badgeTexCache[key];
      const cv = document.createElement('canvas');
      cv.width = 256; cv.height = 160;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 256, 160);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 240, 144);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 96px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, 128, 86);
      const tex = new window.THREE.CanvasTexture(cv);
      this.state.badgeTexCache[key] = tex;
      return tex;
    },

    spawnConfettiBurst() {
      const THREE = window.THREE;
      if (!THREE || !this.state.scene) return;
      const colors = [0x0e7490, 0x14532d, 0xC06A23, 0xfbbf24, 0x38bdf8];
      const geo = new THREE.BoxGeometry(0.16, 0.16, 0.05);
      for (let i = 0; i < 24; i++) {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
        m.position.set(this.state.playerGroup.position.x, 2.1, 0);
        this.state.scene.add(m);
        this.state.confetti.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 9,
          vy: 4 + Math.random() * 6,
          vz: (Math.random() - 0.5) * 7,
          life: 1.1
        });
      }
    },

    spawnQuizGate(qIdx) {
      const THREE = window.THREE;
      if (this.state.activeGate) {
        this.state.scene.remove(this.state.activeGate.group);
        this.state.activeGate = null;
      }
      const q = this.state.questions[qIdx];
      if (!q) return;

      const group = new THREE.Group();
      const letters = ['أ', 'ب', 'ج'];
      const colors = ['#0e7490', '#C06A23', '#14532d'];
      const hexNums = [0x0e7490, 0xC06A23, 0x14532d];

      const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.36, 0.42), frameMat);
      beam.position.set(0, 4.45, 0);
      group.add(beam);

      [-3.85, -1.25, 1.25, 3.85].forEach(px => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.45, 0.32), frameMat);
        pillar.position.set(px, 2.22, 0);
        group.add(pillar);
      });

      const panels = [];
      for (let i = 0; i < 3; i++) {
        const lx = this.LANE_X[i];
        const pMat = new THREE.MeshBasicMaterial({ color: hexNums[i], transparent: true, opacity: 0.26, side: THREE.DoubleSide });
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.55), pMat);
        panel.position.set(lx, 1.85, 0);
        group.add(panel);
        panels.push(pMat);

        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(2.15, 1.25),
          new THREE.MeshBasicMaterial({ map: this.getBadgeTexture(letters[i], colors[i]) })
        );
        sign.position.set(lx, 3.58, 0.14);
        group.add(sign);
      }

      group.position.set(0, 0, -96);
      this.state.scene.add(group);
      this.state.activeGate = { group, question: q, z: -96, panels };
      this.state.gateResolved = false;

      if (byId('mr3dQMeta')) byId('mr3dQMeta').innerHTML = `<i class="fa-solid fa-bullseye"></i> بوابة السؤال ${qIdx + 1} من ${this.state.questions.length} • وضع التركيز (تباطؤ 45%)`;
      if (byId('mr3dQText')) byId('mr3dQText').textContent = q.question;
      for (let i = 0; i < 3; i++) {
        const el = byId('mr3dOpt' + i);
        if (el) el.textContent = q.options[i] ? q.options[i].text : '';
      }
      this.highlightActiveAnswerCard();
    },

    highlightActiveAnswerCard() {
      const classes = ['active-teal', 'active-amber', 'active-green'];
      for (let i = 0; i < 3; i++) {
        const card = byId('mr3dCard' + i);
        const tag = byId('mr3dTag' + i);
        const isCurrent = (i - 1) === this.state.lane;
        if (card) {
          card.classList.remove('active-teal', 'active-amber', 'active-green');
          if (isCurrent) card.classList.add(classes[i]);
        }
        if (tag) {
          tag.textContent = isCurrent ? 'مسارك الحالي' : '';
          tag.style.display = isCurrent ? 'inline-block' : 'none';
        }
      }
    },

    showToast(text, bg) {
      const t = byId('mr3dToast');
      if (!t) return;
      t.textContent = text;
      t.style.background = bg;
      t.classList.add('show');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => t.classList.remove('show'), 1400);
    },

    updateHud() {
      if (byId('mr3dHearts')) byId('mr3dHearts').innerHTML = `<i class="fa-solid fa-heart"></i> ${this.state.hearts}`;
      if (byId('mr3dScore')) byId('mr3dScore').innerHTML = `<i class="fa-solid fa-star" style="color:#C06A23;"></i> ${this.state.score}`;
      if (byId('mr3dProgress')) byId('mr3dProgress').innerHTML = `<i class="fa-solid fa-flag"></i> ${Math.min(this.state.qIndex + 1, this.state.questions.length)}/${this.state.questions.length}`;
    },

    startNewRun() {
      this.state.running = true;
      this.state.paused = false;
      this.state.finished = false;
      this.state.hearts = 3;
      this.state.score = 0;
      this.state.distance = 0;
      this.state.nextGateAt = this.GATE_CYCLE;
      this.state.lane = 0;
      this.state.playerY = 0;
      this.state.velY = 0;
      this.state.isJumping = false;
      this.state.qIndex = 0;
      this.state.correctCount = 0;
      this.state.wrongLog = [];
      this.state.spawnCooldown = 0.8;

      if (this.state.activeGate) {
        this.state.scene.remove(this.state.activeGate.group);
        this.state.activeGate = null;
      }
      this.state.obstacles.forEach(o => { o.active = false; o.mesh.visible = false; });
      this.state.coins.forEach(co => { co.active = false; co.mesh.visible = false; });

      const ov = byId('mr3dOverlay');
      if (ov) ov.style.display = 'none';
      byId('mr3dQBanner')?.classList.remove('visible');
      byId('mr3dAnsBar')?.classList.remove('visible');
      this.updateHud();
      this.highlightActiveAnswerCard();

      this.state.lastTime = performance.now();
      const loop = now => {
        if (!this.state.running) return;
        this.state.animId = requestAnimationFrame(loop);
        const dt = Math.min(0.05, (now - this.state.lastTime) / 1000);
        this.state.lastTime = now;
        if (!this.state.paused) this.tick(dt, now * 0.001);
        if (this.state.renderer && this.state.scene && this.state.camera) {
          this.state.renderer.render(this.state.scene, this.state.camera);
        }
      };
      this.state.animId = requestAnimationFrame(loop);
    },

    tick(dt, elapsed) {
      const s = this.state;

      // تباطؤ الزمن (45%) عند الاقتراب من البوابة
      let targetSpeed = s.baseSpeed;
      if (s.activeGate && !s.gateResolved) {
        const distToGate = -s.activeGate.z;
        if (distToGate <= this.REVEAL_DIST && distToGate > -2) {
          byId('mr3dQBanner')?.classList.add('visible');
          byId('mr3dAnsBar')?.classList.add('visible');
        }
        if (distToGate <= this.SLOWMO_DIST && distToGate > 0) {
          targetSpeed = s.baseSpeed * 0.55;
        }
      }
      s.currentSpeed += (targetSpeed - s.currentSpeed) * Math.min(1, dt * 6);
      s.distance += s.currentSpeed * dt;

      // حركة ستتش التعبان العرضية + القفز + الأنيميشن
      const targetX = this.LANE_X[s.lane + 1];
      s.playerGroup.position.x += (targetX - s.playerGroup.position.x) * Math.min(1, dt * 14);
      if (s.isJumping) {
        s.playerY += s.velY * dt;
        s.velY -= 36 * dt;
        if (s.playerY <= 0) { s.playerY = 0; s.velY = 0; s.isJumping = false; }
      }
      s.playerGroup.position.y = s.playerY;
      const swing = Math.sin(elapsed * 12) * 0.55;
      if (s.leftLeg) s.leftLeg.rotation.x = swing;
      if (s.rightLeg) s.rightLeg.rotation.x = -swing;
      if (s.leftArm) s.leftArm.rotation.x = -swing * 0.6;
      if (s.rightArm) s.rightArm.rotation.x = swing * 0.6;
      if (s.leftEar) s.leftEar.rotation.z = 0.72 + Math.sin(elapsed * 8) * 0.12;
      if (s.rightEar) s.rightEar.rotation.z = -0.72 - Math.sin(elapsed * 8) * 0.12;
      if (s.sweatDrop) s.sweatDrop.position.y = 2.08 - ((elapsed * 0.8) % 0.25);

      // تدوير الديكور الجانبي
      s.decor.forEach(dg => {
        dg.position.z += s.currentSpeed * dt;
        if (dg.position.z > 12) dg.position.z -= 154;
      });

      // تحديث جزيئات الاحتفال (Confetti)
      for (let i = s.confetti.length - 1; i >= 0; i--) {
        const p = s.confetti[i];
        p.life -= dt;
        p.vy -= 14 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += dt * 7;
        p.mesh.rotation.y += dt * 5;
        if (p.life <= 0) {
          s.scene.remove(p.mesh);
          s.confetti.splice(i, 1);
        }
      }

      // اهتزاز الكاميرا عند الخطأ
      if (s.shakeTimer > 0) {
        s.shakeTimer -= dt;
        s.camera.position.x = (Math.random() - 0.5) * 0.48;
      } else {
        s.camera.position.x += (0 - s.camera.position.x) * Math.min(1, dt * 10);
      }

      // توليد بوابة السؤال كل 100 متر
      if (!s.activeGate && s.qIndex < s.questions.length && s.distance >= s.nextGateAt - 96) {
        this.spawnQuizGate(s.qIndex);
      }

      // تحريك البوابة وتقييم الإجابة
      if (s.activeGate) {
        s.activeGate.z += s.currentSpeed * dt;
        s.activeGate.group.position.z = s.activeGate.z;

        if (!s.gateResolved && s.activeGate.z >= -0.4) {
          s.gateResolved = true;
          const chosenIdx = s.lane + 1;
          const opt = s.activeGate.question.options[chosenIdx];
          byId('mr3dQBanner')?.classList.remove('visible');
          byId('mr3dAnsBar')?.classList.remove('visible');

          if (opt && opt.isCorrect) {
            s.score += 100;
            s.correctCount++;
            Sfx.play('correct');
            this.spawnConfettiBurst();
            this.showToast('إجابة صحيحة! +100 نقطة', '#14532d');
          } else {
            s.hearts--;
            s.shakeTimer = 0.42;
            Sfx.play('wrong');
            if (s.activeGate.panels[chosenIdx]) s.activeGate.panels[chosenIdx].color.setHex(0xdc2626);
            const correctOpt = s.activeGate.question.options.find(o => o.isCorrect);
            s.wrongLog.push({
              q: s.activeGate.question.question,
              correct: correctOpt ? correctOpt.text : ''
            });
            this.showToast('خطأ! الصحيح: ' + (correctOpt ? correctOpt.text : ''), '#dc2626');
          }

          s.qIndex++;
          s.nextGateAt = s.distance + this.GATE_CYCLE;
          this.updateHud();

          if (s.hearts <= 0 || s.qIndex >= s.questions.length) {
            setTimeout(() => this.endRun(s.hearts > 0), 350);
            return;
          }
        }
        if (s.activeGate.z > 10) {
          s.scene.remove(s.activeGate.group);
          s.activeGate = null;
        }
      }

      // توليد العوائق والعملات خارج منطقة الأمان (25 متر قبل البوابة)
      const inSafety = s.activeGate && s.activeGate.z > -118 && s.activeGate.z < 5;
      s.spawnCooldown -= dt;
      if (!inSafety && s.spawnCooldown <= 0) {
        s.spawnCooldown = 1.05;
        const obs = s.obstacles.find(o => !o.active);
        const lanePick = Math.floor(Math.random() * 3) - 1;
        if (obs) {
          obs.active = true;
          obs.lane = lanePick;
          obs.z = -92;
          obs.mesh.position.set(this.LANE_X[lanePick + 1], 0.35, obs.z);
          obs.mesh.visible = true;
        }
        const coin = s.coins.find(c => !c.active);
        const coinLane = lanePick === 0 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        if (coin) {
          coin.active = true;
          coin.lane = coinLane;
          coin.z = -92;
          coin.mesh.position.set(this.LANE_X[coinLane + 1], 0.9, coin.z);
          coin.mesh.visible = true;
        }
      }

      // تصادم العوائق
      s.obstacles.forEach(o => {
        if (!o.active) return;
        o.z += s.currentSpeed * dt;
        o.mesh.position.z = o.z;
        if (Math.abs(o.z) < 0.75 && o.lane === s.lane && s.playerY < 0.65) {
          o.active = false;
          o.mesh.visible = false;
          s.hearts--;
          s.shakeTimer = 0.35;
          Sfx.play('wrong');
          this.showToast('اصطدمت بعائق مكتبي! اقفز بـ Space', '#C06A23');
          this.updateHud();
          if (s.hearts <= 0) this.endRun(false);
        } else if (o.z > 10) {
          o.active = false;
          o.mesh.visible = false;
        }
      });

      // جمع العملات (+10)
      s.coins.forEach(co => {
        if (!co.active) return;
        co.z += s.currentSpeed * dt;
        co.mesh.position.z = co.z;
        co.mesh.rotation.z += dt * 4.5;
        if (Math.abs(co.z) < 0.95 && co.lane === s.lane) {
          co.active = false;
          co.mesh.visible = false;
          s.score += 10;
          Sfx.play('coin');
          this.updateHud();
        } else if (co.z > 10) {
          co.active = false;
          co.mesh.visible = false;
        }
      });
    },

    endRun(victory) {
      this.state.running = false;
      this.state.finished = true;
      if (this.state.animId) { cancelAnimationFrame(this.state.animId); this.state.animId = null; }
      byId('mr3dQBanner')?.classList.remove('visible');
      byId('mr3dAnsBar')?.classList.remove('visible');

      const total = this.state.questions.length;
      const correct = this.state.correctCount;
      const pct = Math.round((correct / Math.max(1, total)) * 100);

      // حفظ النتيجة تلقائياً في MedProgress و MedStorage
      const storage = window.MEDNERD_EXT && window.MEDNERD_EXT.MedStorage;
      if (storage) {
        storage.recordExamAttempt({
          topic: this.state.topicName,
          sourceTool: 'MedRunner3D',
          total,
          correct,
          timeSec: Math.round(this.state.distance / Math.max(1, this.state.baseSpeed)),
          weakDomains: pct < 65 ? [this.state.topicName] : []
        });
        storage.recordStudyMinutes(5, 'MedRunner3D: ' + this.state.topicName);
      }

      const ov = byId('mr3dOverlay');
      if (!ov) return;
      const reviewHtml = this.state.wrongLog.length
        ? `<div style="text-align:start;max-width:560px;width:100%;margin:12px 0;padding:12px 14px;border-radius:12px;border:1.5px solid #dc2626;background:rgba(220,38,38,0.08);font-size:13px;">
            <b style="color:#dc2626;"><i class="fa-solid fa-circle-xmark"></i> مراجعة الأخطاء:</b>
            <ul style="margin:6px 0 0;padding-inline-start:18px;">
              ${this.state.wrongLog.map(w => `<li style="margin-bottom:5px;"><b>${esc(w.q)}</b><br>الصحيح: <span style="color:#14532d;font-weight:800;">${esc(w.correct)}</span></li>`).join('')}
            </ul>
          </div>`
        : `<p style="color:#14532d;font-weight:800;margin:8px 0;"><i class="fa-solid fa-award"></i> أداء مثالي بدون أي خطأ!</p>`;

      ov.innerHTML = `
        <h2 style="margin:0 0 8px;color:${victory ? '#14532d' : '#dc2626'};">
          ${victory ? 'أحسنت! أنهيت جولة المراجعة بنجاح' : 'انتهت القلوب — حاول مجدداً'}
        </h2>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin:10px 0;">
          <span class="mr3d-pill"><i class="fa-solid fa-star" style="color:#C06A23;"></i> النقاط: ${this.state.score}</span>
          <span class="mr3d-pill"><i class="fa-solid fa-bullseye" style="color:#0e7490;"></i> الدقة: ${correct}/${total} (${pct}%)</span>
        </div>
        ${reviewHtml}
        <button type="button" class="btn-primary" style="margin-top:10px;" onclick="window.MEDNERD_EXT.MedRunner3D.startNewRun()">
          <i class="fa-solid fa-rotate-right"></i> إعادة الجري بنفس الأسئلة
        </button>`;
      ov.style.display = 'flex';
    }
  };

  /* ==========================================================================
     تسجيل اللعبة تلقائياً في منصة MEDNERD AI دون تعديل الملفات الأخرى
     ========================================================================== */
  const RUNNER_TOOL_DEF = {
    id: 'med_runner_3d',
    category: 'exam',
    dept: 'EXAMS',
    name: 'MEDNERD Runner 3D',
    icon: 'fa-gamepad',
    badge: 'لعبة دراسة 3D',
    custom: true,
    desc: 'لعبة جري لانهائي ثلاثية الأبعاد ببطولة ستتش التعبان: ارفع محاضرتك PDF أو الصق أسئلة JSON واختر بوابة الإجابة الصحيحة بثيم ميدنيرد البيج والليلي.',
    keywords: 'subway runner 3d game stitch mcq quiz gates لعبة سبوي دراسة ستتش',
    btn: ['fa-play', 'تشغيل لعبة MEDNERD Runner 3D'],
    fields: [
      [
        { id: 'mr_mode', type: 'select', label: 'مصدر الأسئلة:', opts: [['quick', 'تجربة سريعة (أسئلة طبية جاهزة)'], ['ai', 'توليد بالذكاء الاصطناعي من PDF أو نص'], ['json', 'استيراد مصفوفة JSON مباشرة']] },
        { id: 'mr_theme', type: 'select', label: 'ثيم اللعبة الافتراضي:', opts: [['beige', 'ثيم ميدنيرد البيج (#fdfbf7)'], ['dark', 'الوضع الليلي الداكن (#0b1120)']] },
        { id: 'mr_speed', type: 'select', label: 'سرعة الجري:', opts: [['slow', 'بطيء (تركيز مريح)'], ['medium', 'متوسط (متوازن)'], ['fast', 'سريع (تحدي)']] },
        { id: 'mr_count', type: 'number', label: 'عدد بوابات الأسئلة (AI):', def: 6, min: 3, max: 15 }
      ],
      { id: 'mr_pdf', type: 'file', accept: '.pdf,application/pdf', label: 'رفع محاضرة PDF (في وضع الذكاء الاصطناعي):' },
      { id: 'mr_text', type: 'textarea', rows: 3, label: 'نص المحاضرة أو مصفوفة JSON (اختياري في التجربة السريعة):', ph: 'ألصق نص المحاضرة أو JSON الأسئلة هنا...' }
    ]
  };

  function installRunnerPlugin() {
    window.MEDNERD_EXT = window.MEDNERD_EXT || {};
    window.MEDNERD_EXT.MedRunner3D = MedRunner3D;

    if (typeof EN_EXACT === 'object') EN_EXACT['لعبة دراسة 3D'] = 'Study Runner 3D';
    if (typeof EN_TOOLS === 'object') {
      EN_TOOLS.med_runner_3d = {
        d: '3D Endless Study Runner starring Tired Stitch: upload PDF/text or JSON MCQ gates with MEDNERD Beige & Dark themes.',
        l: ['Question Source:', 'Default Theme:', 'Running Speed:', 'AI Gate Count:', 'Upload Lecture PDF (AI mode):', 'Lecture Text or JSON Array:'],
        p: [null, null, null, null, null, 'Paste lecture text or JSON array...'],
        b: 'Launch MEDNERD Runner 3D'
      };
    }

    if (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS)) {
      const idx = TOOLS.findIndex(t => t.id === RUNNER_TOOL_DEF.id);
      if (idx === -1) TOOLS.push(RUNNER_TOOL_DEF);
      else TOOLS[idx] = RUNNER_TOOL_DEF;
    }

    const prevOpen = window.openToolWorkspace;
    if (typeof prevOpen === 'function' && !prevOpen._mr3dWrapped) {
      window.openToolWorkspace = function (toolId) {
        MedRunner3D.cleanup();
        prevOpen.apply(this, arguments);
        if (toolId === 'med_runner_3d') {
          const btn = byId('primaryActionBtn');
          if (btn) {
            btn.removeAttribute('onclick');
            btn.onclick = () => MedRunner3D.run();
          }
        }
      };
      window.openToolWorkspace._mr3dWrapped = true;
    }

    ['doCloseWorkspace', 'resetCurrentTool'].forEach(fnName => {
      const orig = window[fnName];
      if (typeof orig === 'function' && !orig._mr3dWrapped) {
        window[fnName] = function () {
          MedRunner3D.cleanup();
          return orig.apply(this, arguments);
        };
        window[fnName]._mr3dWrapped = true;
      }
    });

    if (typeof filterTools === 'function') filterTools();
    const ap = byId('allPill');
    if (ap && typeof TOOLS !== 'undefined') {
      ap.textContent = (isEnLang() ? 'All tools (' : 'جميع الأدوات (') + TOOLS.length + ')';
    }

    // ضمان ظهور البطاقة عند الضغط على فلتر EXAMS في شريط الأقسام
    const deptBar = byId('mnDeptFilterBar');
    if (deptBar && !deptBar._mr3dHooked) {
      deptBar.addEventListener('click', ev => {
        const chip = ev.target.closest('.mn-dept-chip');
        if (!chip || chip.getAttribute('data-dept') !== 'EXAMS') return;
        setTimeout(() => {
          document.querySelectorAll('[data-tool-id="med_runner_3d"], .tool-card').forEach(card => {
            const tid = card.getAttribute('data-tool-id') || (card.getAttribute('onclick') || '').match(/openToolWorkspace\(['"]([^'"]+)['"]\)/)?.[1];
            if (tid === 'med_runner_3d') card.style.display = '';
          });
        }, 0);
      });
      deptBar._mr3dHooked = true;
    }

    window.addEventListener('beforeunload', () => MedRunner3D.cleanup());
  }

  if (document.readyState === 'complete') {
    installRunnerPlugin();
  } else {
    window.addEventListener('load', installRunnerPlugin);
  }
})();
