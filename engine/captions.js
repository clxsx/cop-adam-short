// engine/captions.js — Cok-Tarzli Deterministik Altyazi & Ust HUD Motoru (cop-adam | roblox)
// - cop-adam (Rick's Clips): Y=%70.55, beyaz #FFFFFF, 76px, 17px siyah kontur, sifir animasyon (hard-swap)
// - roblox: Y=%67.2, altin sarisi #FFE81A, 84px, 18px siyah kontur, 0.095 sn yayli deterministik pop-in

export class CaptionOverlay {
  constructor(rootEl, cues = [], opts = {}) {
    this.cues = cues;
    this.lastText = null;
    this.lastCueStart = -1;

    const {
      topPercent = 70.55,
      fontSizePx = 76,
      strokePx = 17,
      color = '#FFFFFF',
      highlightColor = '#EE2D24',
      shadow = '0 5px 0 #000000, 0 8px 14px rgba(0, 0, 0, 0.62)',
      popIn = false,
      progressive = false,
      uppercase = false,
      multiLine = false,
      popDuration = 0.095,
      popOvershoot = 1.08,
      fontUrl = './assets/fonts/NotoSans-Black.ttf',
      fontFamily = "'RCBlack', 'Noto Sans Black', 'Montserrat', 'Inter', sans-serif",
    } = opts;

    this.baseFontSizePx = fontSizePx;
    this.baseColor = color;
    this.highlightColor = highlightColor;
    this.popIn = Boolean(popIn);
    this.progressive = Boolean(progressive);
    this.uppercase = Boolean(uppercase);
    this.multiLine = Boolean(multiLine);
    this.popDuration = Math.max(0.01, Number(popDuration) || 0.095);
    this.popOvershoot = Number(popOvershoot) || 1.08;
    this.lastRenderKey = null;

    // Gomulu 900-Black fontu @font-face ile bellege bagla (sistem fontuna dusmeyi %100 onler!)
    if (!document.getElementById('rc-caption-font-style')) {
      const styleEl = document.createElement('style');
      styleEl.id = 'rc-caption-font-style';
      styleEl.textContent = `
        @font-face {
          font-family: 'RCBlack';
          src: url('${fontUrl}') format('truetype');
          font-weight: 900;
          font-style: normal;
          font-display: block;
        }
      `;
      document.head.appendChild(styleEl);
      if (document.fonts && document.fonts.load) {
        document.fonts.load(`900 ${fontSizePx}px RCBlack`).catch(() => {});
      }
    }

    const wrap = document.createElement('div');
    wrap.id = 'rc-caption-wrap';
    wrap.setAttribute('data-layout-allow-caption-zone', 'true');
    Object.assign(wrap.style, {
      position: 'absolute',
      left: '5%',
      right: '5%',
      top: `${topPercent}%`,
      transform: 'translateY(-50%)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      pointerEvents: 'none',
      zIndex: '50',
    });

    const textEl = document.createElement('span');
    textEl.id = 'rc-caption-text';
    textEl.setAttribute('data-layout-allow-safe-zone', 'true');
    Object.assign(textEl.style, {
      fontFamily,
      fontWeight: '900',
      fontSize: `${fontSizePx}px`,
      lineHeight: '1.08',
      color,
      textAlign: 'center',
      whiteSpace: multiLine ? 'normal' : 'nowrap',
      maxWidth: multiLine ? '90%' : 'none',
      letterSpacing: multiLine ? '-0.01em' : '-0.02em',
      WebkitTextStroke: `${strokePx}px #000000`,
      WebkitFontSmoothing: 'antialiased',
      strokeLinejoin: 'round',
      paintOrder: 'stroke fill',
      textShadow: shadow,
      display: 'inline-block',
      transformOrigin: '50% 55%',
      transform: 'scale(1)',
      visibility: 'hidden',
    });

    wrap.appendChild(textEl);
    rootEl.appendChild(wrap);
    this.wrap = wrap;
    this.textEl = textEl;

    // Opsiyonel ust HUD rozeti (orn. Roblox "● SAVED 1/12" veya "● PUAN: 7.000.000")
    const hudWrap = document.createElement('div');
    hudWrap.id = 'rc-top-hud';
    hudWrap.setAttribute('data-layout-allow-safe-zone', 'true');
    Object.assign(hudWrap.style, {
      position: 'absolute',
      top: '5.5%',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'none',
      alignItems: 'center',
      gap: '14px',
      padding: '10px 28px',
      borderRadius: '999px',
      background: 'rgba(14, 18, 28, 0.84)',
      border: '4px solid #FFE81A',
      boxShadow: '0 6px 20px rgba(0, 0, 0, 0.45)',
      pointerEvents: 'none',
      zIndex: '55',
      fontFamily,
      fontWeight: '900',
      fontSize: '32px',
      letterSpacing: '0.03em',
      color: '#FFFFFF',
      whiteSpace: 'nowrap',
    });

    const hudDot = document.createElement('span');
    Object.assign(hudDot.style, {
      width: '18px',
      height: '18px',
      borderRadius: '50%',
      background: '#FFE81A',
      display: 'inline-block',
      flexShrink: '0',
    });
    const hudLabel = document.createElement('span');
    hudWrap.appendChild(hudDot);
    hudWrap.appendChild(hudLabel);
    rootEl.appendChild(hudWrap);

    this.hudWrap = hudWrap;
    this.hudDot = hudDot;
    this.hudLabel = hudLabel;
  }

  setCues(cues) {
    this.cues = cues || [];
    this.lastText = null;
    this.lastCueStart = -1;
  }

  /**
   * Roblox tarzindaki ust durum rozetini gosterir veya gizler (null verirseniz gizlenir).
   */
  setTopHud(cfg) {
    if (!cfg || !cfg.text) {
      this.hudWrap.style.display = 'none';
      return;
    }
    const accent = cfg.color || '#FFE81A';
    this.hudWrap.style.display = 'inline-flex';
    this.hudWrap.style.borderColor = accent;
    this.hudDot.style.background = accent;
    this.hudLabel.textContent = cfg.text;
  }

  /**
   * t saniyesinde ekranda gorunecek tek satirlik altyaziyi deterministik olarak gunceller.
   */
  update(t) {
    let activeCue = null;
    for (let i = 0; i < this.cues.length; i++) {
      const c = this.cues[i];
      if (t >= c.start && t < c.end) {
        activeCue = c;
        break;
      }
    }

    const activeStart = activeCue ? activeCue.start : -1;

    // Tarihi hikaye tarzi: kelime-kelime kademeli acilan 1-2 satirlik buyuk harfli altyazi
    if (this.progressive) {
      if (!activeCue) {
        if (this.lastRenderKey !== '') {
          this.lastRenderKey = '';
          this.textEl.style.visibility = 'hidden';
          this.textEl.innerHTML = '';
        }
        return;
      }

      const rawWords = Array.isArray(activeCue.words) && activeCue.words.length > 0
        ? activeCue.words
        : [{ text: activeCue.text || '', start: activeCue.start, end: activeCue.end, highlight: activeCue.highlight }];

      const visibleWords = [];
      for (let i = 0; i < rawWords.length; i++) {
        const w = rawWords[i];
        if (t >= w.start - 0.015 || i === 0) {
          visibleWords.push(w);
        }
      }

      const fmt = (str) => (this.uppercase ? String(str || '').toLocaleUpperCase('tr-TR') : String(str || ''));
      const fullTextLen = rawWords.map((w) => w.text).join(' ').length;
      const scale = fullTextLen > 28 ? Math.max(0.84, 28 / fullTextLen) : 1.0;
      this.textEl.style.fontSize = `${Math.round(this.baseFontSizePx * scale)}px`;
      this.textEl.style.visibility = 'visible';

      const key = `${activeStart}:${visibleWords.length}`;
      if (key !== this.lastRenderKey) {
        this.lastRenderKey = key;
        this.textEl.innerHTML = '';
        visibleWords.forEach((w, idx) => {
          if (idx > 0) this.textEl.appendChild(document.createTextNode(' '));
          const span = document.createElement('span');
          span.textContent = fmt(w.text);
          span.dataset.wstart = String(w.start);
          const isHi = Boolean(w.highlight || activeCue.highlight);
          Object.assign(span.style, {
            display: 'inline-block',
            color: isHi ? this.highlightColor : this.baseColor,
            transformOrigin: '50% 65%',
          });
          this.textEl.appendChild(span);
        });
      }

      // En son eklenen kelimeye referanstaki gibi hafif pop-in ver
      const spans = this.textEl.querySelectorAll('span');
      spans.forEach((span) => {
        const ws = Number(span.dataset.wstart) || 0;
        const age = Math.max(0, t - ws);
        let s = 1.0;
        if (age < this.popDuration) {
          const u = age / this.popDuration;
          const easeOut = 1 - Math.pow(1 - u, 3);
          s = 0.72 + (this.popOvershoot - 0.72) * easeOut;
          if (u > 0.7) {
            const p = (u - 0.7) / 0.3;
            s = this.popOvershoot + (1.0 - this.popOvershoot) * p;
          }
        }
        span.style.transform = `scale(${s.toFixed(4)})`;
      });
      return;
    }

    const activeText = activeCue ? activeCue.text : '';

    if (activeText !== this.lastText || activeStart !== this.lastCueStart) {
      this.lastText = activeText;
      this.lastCueStart = activeStart;

      if (!activeText) {
        this.textEl.style.visibility = 'hidden';
        this.textEl.textContent = '';
        this.textEl.style.transform = 'scale(1)';
        return;
      }

      const len = activeText.length;
      const scale = len > 14 ? Math.max(0.76, 14 / len) : 1.0;
      this.textEl.style.fontSize = `${Math.round(this.baseFontSizePx * scale)}px`;
      this.textEl.textContent = activeText;
      this.textEl.style.visibility = 'visible';
    }

    // Roblox tarzi deterministik pop-in yayi (0.48 -> overshoot -> 1.0)
    if (this.popIn && activeCue) {
      const age = Math.max(0, t - activeCue.start);
      let s = 1.0;
      if (age < this.popDuration) {
        const u = age / this.popDuration;
        if (u < 0.65) {
          const p = u / 0.65;
          const easeOut = 1 - Math.pow(1 - p, 3);
          s = 0.48 + (this.popOvershoot - 0.48) * easeOut;
        } else {
          const p = (u - 0.65) / 0.35;
          const smooth = p * p * (3 - 2 * p);
          s = this.popOvershoot + (1.0 - this.popOvershoot) * smooth;
        }
      }
      this.textEl.style.transform = `scale(${s.toFixed(4)})`;
    }
  }
}
