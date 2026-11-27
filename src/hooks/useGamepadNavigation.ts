import { useEffect, useRef } from 'react';
import { soundEngine } from '../game/audio/SoundEngine';

/**
 * Navegación completa por foco para Android TV, Android TV Box y mandos Bluetooth.
 * Soporta cruceta (D-Pad), stick izquierdo, teclas de flecha, botón A/Enter y botón B/Atrás.
 */
export function useGamepadNavigation(
  enabled: boolean,
  onBack?: () => void
) {
  const backRef = useRef(onBack);
  backRef.current = onBack;

  useEffect(() => {
    if (!enabled) return;

    const getFocusables = (): HTMLElement[] => {
      return Array.from(
        document.querySelectorAll<HTMLElement>('[data-focusable="true"]:not([disabled])')
      ).filter((el) => el.offsetParent !== null);
    };

    const moveFocus = (dx: number, dy: number) => {
      const items = getFocusables();
      if (!items.length) return;
      const active = document.activeElement as HTMLElement | null;
      const currentIdx = active ? items.indexOf(active) : -1;

      if (currentIdx === -1) {
        items[0].focus();
        return;
      }

      // Navegación espacial basada en rectángulos en pantalla
      const curRect = items[currentIdx].getBoundingClientRect();
      const curCx = curRect.left + curRect.width / 2;
      const curCy = curRect.top + curRect.height / 2;

      let bestEl: HTMLElement | null = null;
      let bestScore = Infinity;

      for (let i = 0; i < items.length; i++) {
        if (i === currentIdx) continue;
        const r = items[i].getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const vx = cx - curCx;
        const vy = cy - curCy;

        const dot = vx * dx + vy * dy;
        if (dot <= 8) continue;

        const perp = Math.abs(vx * -dy + vy * dx);
        const score = dot + perp * 2.2;
        if (score < bestScore) {
          bestScore = score;
          bestEl = items[i];
        }
      }

      if (!bestEl) {
        // Fallback lineal
        const dir = dx + dy > 0 ? 1 : -1;
        const nextIdx = (currentIdx + dir + items.length) % items.length;
        bestEl = items[nextIdx];
      }

      bestEl.focus();
      bestEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      soundEngine.playClick();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        if (e.key === 'Escape') {
          (document.activeElement as HTMLElement).blur();
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        moveFocus(1, 0);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        moveFocus(-1, 0);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveFocus(0, 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveFocus(0, -1);
      } else if (e.key === 'Escape' || e.key === 'Backspace') {
        if (backRef.current) {
          e.preventDefault();
          backRef.current();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);

    // Polling de Gamepad para menús en Android TV
    let rafId = 0;
    let lastNavAt = 0;
    let prevA = false;
    let prevB = false;

    const pollPad = (now: number) => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) {
        if (!pad || !pad.connected) continue;

        let dx = 0;
        let dy = 0;
        if (pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.55) dx = -1;
        else if (pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.55) dx = 1;
        else if (pad.buttons[12]?.pressed || (pad.axes[1] ?? 0) < -0.55) dy = -1;
        else if (pad.buttons[13]?.pressed || (pad.axes[1] ?? 0) > 0.55) dy = 1;

        if ((dx !== 0 || dy !== 0) && now - lastNavAt > 180) {
          lastNavAt = now;
          moveFocus(dx, dy);
        }

        const btnA = Boolean(pad.buttons[0]?.pressed);
        if (btnA && !prevA) {
          const active = document.activeElement as HTMLElement | null;
          if (active && active.getAttribute('data-focusable') === 'true') {
            active.click();
          } else {
            const first = getFocusables()[0];
            first?.focus();
          }
        }
        prevA = btnA;

        const btnB = Boolean(pad.buttons[1]?.pressed);
        if (btnB && !prevB && backRef.current) {
          backRef.current();
        }
        prevB = btnB;
        break;
      }
      rafId = requestAnimationFrame(pollPad);
    };

    rafId = requestAnimationFrame(pollPad);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      cancelAnimationFrame(rafId);
    };
  }, [enabled]);
}
