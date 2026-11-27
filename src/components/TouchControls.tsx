import React, { useRef, useState } from 'react';
import { InputManager } from '../game/controls/InputManager';

interface TouchControlsProps {
  input: InputManager | null;
  visible: boolean;
  canDoubleBoost: boolean;
  sensitivity: number;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  input,
  visible,
  canDoubleBoost,
  sensitivity,
}) => {
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const camPointerId = useRef<number | null>(null);
  const camLast = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  if (!visible) return null;

  const maxRadius = 46;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex justify-between items-end p-5 sm:p-8">
      {/* Zona de arrastre de cámara en la mitad derecha */}
      <div
        className="pointer-events-auto fixed inset-y-0 right-0 w-1/2 z-10"
        onPointerDown={(e) => {
          if (camPointerId.current !== null) return;
          camPointerId.current = e.pointerId;
          camLast.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (camPointerId.current !== e.pointerId || !input) return;
          const dx = e.clientX - camLast.current.x;
          const dy = e.clientY - camLast.current.y;
          camLast.current = { x: e.clientX, y: e.clientY };
          input.addCameraDelta(-dx * 0.0055 * sensitivity, dy * 0.004 * sensitivity);
        }}
        onPointerUp={(e) => {
          if (camPointerId.current === e.pointerId) camPointerId.current = null;
        }}
        onPointerCancel={(e) => {
          if (camPointerId.current === e.pointerId) camPointerId.current = null;
        }}
      />

      {/* Joystick Virtual Izquierdo */}
      <div
        className="pointer-events-auto relative z-20 w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-slate-900/55 border-2 border-white/25 flex items-center justify-center touch-none"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          joyPointerId.current = e.pointerId;
          const rect = e.currentTarget.getBoundingClientRect();
          joyOrigin.current = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          };
          setKnobOffset({ x: 0, y: 0 });
        }}
        onPointerMove={(e) => {
          if (joyPointerId.current !== e.pointerId || !input) return;
          const dx = e.clientX - joyOrigin.current.x;
          const dy = e.clientY - joyOrigin.current.y;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(maxRadius, dist);
          const angle = Math.atan2(dy, dx);
          const kx = Math.cos(angle) * clamped;
          const ky = Math.sin(angle) * clamped;
          setKnobOffset({ x: kx, y: ky });
          input.setTouchMove(kx / maxRadius, ky / maxRadius);
        }}
        onPointerUp={(e) => {
          if (joyPointerId.current === e.pointerId) {
            joyPointerId.current = null;
            setKnobOffset({ x: 0, y: 0 });
            input?.setTouchMove(0, 0);
          }
        }}
        onPointerCancel={(e) => {
          if (joyPointerId.current === e.pointerId) {
            joyPointerId.current = null;
            setKnobOffset({ x: 0, y: 0 });
            input?.setTouchMove(0, 0);
          }
        }}
      >
        <div
          className="w-14 h-14 rounded-full bg-amber-400/90 border-2 border-white shadow-lg"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Botones grandes de Acción (Derecha) */}
      <div className="pointer-events-auto relative z-20 flex items-end gap-4">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            input?.triggerTouchSlide();
          }}
          className="w-20 h-20 sm:w-22 sm:h-22 rounded-full bg-sky-500/85 active:scale-95 border-2 border-white/60 text-white font-display font-extrabold text-xs tracking-wide shadow-xl flex items-center justify-center touch-none"
        >
          DESLIZAR
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            input?.triggerTouchJump();
          }}
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-amber-400/95 active:scale-95 border-3 border-white text-slate-950 font-display font-black text-sm tracking-wide shadow-2xl flex flex-col items-center justify-center touch-none"
        >
          <span>SALTAR</span>
          {canDoubleBoost && (
            <span className="text-[10px] font-bold text-slate-900">x2 IMPULSO</span>
          )}
        </button>
      </div>
    </div>
  );
};
