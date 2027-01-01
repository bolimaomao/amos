/* AMOS Documentary Presentation Layer
 * Purely visual, deterministic, and optional. This module never changes campaign data,
 * unit state, event timestamps, camera plans, or renderer/encoder behavior.
 */
(function attachAMOSDocumentaryEffects(root) {
  'use strict';

  const state = {
    enabled: true,
    version: '1.0.0',
    frames: 0,
    lastTime: null,
    lastResult: null
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function fract(value) {
    return value - Math.floor(value);
  }

  function hash(value) {
    const n = Math.sin(value * 127.1 + 311.7) * 43758.5453123;
    return fract(n);
  }

  function render(ctx, canvas, time, campaign, shot) {
    if (!state.enabled || !ctx || !canvas) return { rendered: false, reason: 'disabled-or-missing-context' };

    const width = Number(canvas.clientWidth || canvas.width || 0);
    const height = Number(canvas.clientHeight || canvas.height || 0);
    const day = Number(time);
    if (!(width > 0 && height > 0 && Number.isFinite(day))) {
      return { rendered: false, reason: 'invalid-frame' };
    }

    // This layer deliberately uses screen-space decoration only. It does not infer
    // explosions, impacts, casualties, unit movement, or any other campaign facts.
    ctx.save();
    try {
      const scale = clamp(Math.min(width / 1920, height / 1080), 0.48, 2.2);

      // Restrained cold-film vignette keeps attention near the active battlefield.
      const vignette = ctx.createRadialGradient(
        width * 0.5, height * 0.46, Math.min(width, height) * 0.18,
        width * 0.5, height * 0.46, Math.max(width, height) * 0.72
      );
      vignette.addColorStop(0, 'rgba(2, 8, 13, 0)');
      vignette.addColorStop(0.68, 'rgba(2, 8, 13, 0.025)');
      vignette.addColorStop(1, 'rgba(2, 8, 13, 0.19)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      // A few deterministic ice motes add depth without hiding map symbols.
      // Their positions are derived only from the presentation clock and fixed seeds.
      ctx.fillStyle = 'rgba(213, 232, 239, 0.19)';
      for (let i = 0; i < 26; i++) {
        const seed = i + 1;
        const drift = day * (0.22 + hash(seed + 90) * 0.36);
        const x = fract(hash(seed) + drift * 0.013) * width;
        const y = fract(hash(seed + 31) + drift * 0.019) * height;
        const radius = (0.45 + hash(seed + 62) * 0.9) * scale;
        ctx.globalAlpha = 0.12 + hash(seed + 120) * 0.16;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fine corner registration marks give the frame a restrained documentary finish.
      const inset = 18 * scale;
      const arm = 22 * scale;
      ctx.globalAlpha = 0.34;
      ctx.strokeStyle = 'rgba(190, 213, 224, 0.62)';
      ctx.lineWidth = Math.max(0.7, 0.85 * scale);
      ctx.beginPath();
      ctx.moveTo(inset, inset + arm); ctx.lineTo(inset, inset); ctx.lineTo(inset + arm, inset);
      ctx.moveTo(width - inset - arm, inset); ctx.lineTo(width - inset, inset); ctx.lineTo(width - inset, inset + arm);
      ctx.moveTo(inset, height - inset - arm); ctx.lineTo(inset, height - inset); ctx.lineTo(inset + arm, height - inset);
      ctx.moveTo(width - inset - arm, height - inset); ctx.lineTo(width - inset, height - inset); ctx.lineTo(width - inset, height - inset - arm);
      ctx.stroke();

      state.frames++;
      state.lastTime = day;
      state.lastResult = {
        rendered: true,
        width,
        height,
        time: day,
        campaignLoaded: !!campaign,
        shotKind: shot && shot.kind ? String(shot.kind) : null,
        decorativeParticles: 26
      };
      return state.lastResult;
    } finally {
      ctx.restore();
    }
  }

  const api = {
    version: state.version,
    render,
    setEnabled(value) {
      state.enabled = !!value;
      return state.enabled;
    },
    isEnabled() {
      return state.enabled;
    },
    probe() {
      return {
        version: state.version,
        enabled: state.enabled,
        frames: state.frames,
        lastTime: state.lastTime,
        lastResult: state.lastResult ? { ...state.lastResult } : null
      };
    },
    resetProbe() {
      state.frames = 0;
      state.lastTime = null;
      state.lastResult = null;
    }
  };

  Object.defineProperty(root, 'AMOSDocumentaryEffects', {
    configurable: true,
    enumerable: false,
    writable: false,
    value: api
  });
})(window);
