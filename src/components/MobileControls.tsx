import React, { useRef, useState } from 'react';
import { MessageSquare, RefreshCw, Zap } from 'lucide-react';
import { VirtualInputState } from './GameCanvas';

interface MobileControlsProps {
  isRotatedLandscape: boolean;
  virtualMoveRef: React.MutableRefObject<VirtualInputState>;
  onAction: () => void;
  onInteract: () => void;
  onCycleTool: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  isRotatedLandscape,
  virtualMoveRef,
  onAction,
  onInteract,
  onCycleTool,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const maxRadius = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;

    // When container is rotated 90deg clockwise for auto-horizontal portrait phones:
    // screen +Y maps to local +X, screen -X maps to local +Y
    if (isRotatedLandscape) {
      const rdx = clientY - cy;
      const rdy = -(clientX - cx);
      dx = rdx;
      dy = rdy;
    }

    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;

    setKnobOffset({ x: kx, y: ky });
    virtualMoveRef.current = {
      dx: dist > 6 ? kx / maxRadius : 0,
      dy: dist > 6 ? ky / maxRadius : 0,
    };
  };

  const resetStick = () => {
    setKnobOffset({ x: 0, y: 0 });
    virtualMoveRef.current = { dx: 0, dy: 0 };
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-16 z-30 flex items-end justify-between px-4 pb-2">
      {/* Left: Virtual Analog Joystick */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-slate-900/65 border-2 border-slate-500/60 backdrop-blur-sm flex items-center justify-center touch-none select-none"
      >
        <div
          className="w-12 h-12 rounded-full bg-amber-400/90 border-2 border-white shadow-lg"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right: Action Buttons */}
      <div className="pointer-events-auto flex items-end gap-2.5 touch-none select-none">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onCycleTool();
          }}
          className="w-12 h-12 rounded-full bg-slate-800/85 border border-slate-500 text-slate-100 flex flex-col items-center justify-center shadow-lg active:scale-95"
        >
          <RefreshCw className="w-4 h-4" />
          <span className="text-[9px] font-semibold mt-0.5">Alat</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onInteract();
          }}
          className="w-14 h-14 rounded-full bg-emerald-600/90 border border-emerald-300 text-white flex flex-col items-center justify-center shadow-lg active:scale-95"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="text-[9px] font-semibold mt-0.5">Bicara</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onAction();
          }}
          className="w-16 h-16 rounded-full bg-amber-500/95 border-2 border-amber-200 text-slate-950 flex flex-col items-center justify-center shadow-xl active:scale-95"
        >
          <Zap className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">Aksi</span>
        </button>
      </div>
    </div>
  );
};
