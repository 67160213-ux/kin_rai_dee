import React, { useRef, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, RotateCw } from 'lucide-react';
import { Restaurant } from '../../types';
import { soundFX } from '../../services/sound';

interface SpinningWheelProps {
  candidates: Restaurant[];
  selectedWinner: Restaurant | null;
  isSpinning: boolean;
  onSpinStart: () => void;
  onSpinEnd: () => void;
}

const WHEEL_COLORS = [
  '#FF8A3D', // Primary Orange
  '#FFA559', // Light Warm Orange
  '#F8B84E', // Amber Yellow
  '#E56F20', // Darker Orange
  '#FF9C6E', // Peach Orange
  '#D46B08', // Deep Amber
  '#FF7A45', // Coral Orange
  '#FA8C16', // Bright Orange
];

export const SpinningWheel: React.FC<SpinningWheelProps> = ({
  candidates,
  selectedWinner,
  isSpinning,
  onSpinStart,
  onSpinEnd,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [currentRotation, setCurrentRotation] = useState(0);
  const rotationRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);

  // If no candidates yet, use placeholder labels
  const items = candidates.length > 0
    ? candidates.map((c) => c.name)
    : ['ก๋วยเตี๋ยวหน้ามน', 'ครัวกังวาน', 'ดีพร้อม บางแสน', 'โนมิสุเกะ ราเมง', 'ย่างเนย ม.บูรพา', 'โกปี๊ฮับ', 'Way Coffee House', 'ส้มตำคุณแหม่ม'];

  const numSegments = items.length;
  const segmentAngle = (2 * Math.PI) / numSegments;

  // Draw wheel on canvas
  const drawWheel = (angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 380;
    const center = size / 2;
    const radius = center - 18;

    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.translate(center, center);

    // Draw Wheel Segments
    ctx.save();
    ctx.rotate(angle);

    const isCompact = numSegments > 10;
    const isUltraCompact = numSegments >= 16;

    for (let i = 0; i < numSegments; i++) {
      const segStart = i * segmentAngle;
      const segEnd = segStart + segmentAngle;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, segStart, segEnd);
      ctx.closePath();

      ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
      ctx.fill();
      ctx.lineWidth = isUltraCompact ? 1.5 : 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Draw segment text
      ctx.save();
      ctx.rotate(segStart + segmentAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      
      const fontSize = isUltraCompact ? '9.5px' : isCompact ? '11px' : '12.5px';
      ctx.font = `bold ${fontSize} Prompt, sans-serif`;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = isUltraCompact ? 2 : 4;

      let label = items[i];
      const maxChars = isUltraCompact ? 11 : isCompact ? 12 : 13;
      if (label.length > maxChars) label = label.substring(0, maxChars - 1) + '…';
      ctx.fillText(label, radius - (isUltraCompact ? 16 : isCompact ? 18 : 22), isUltraCompact ? 3.5 : 4.5);
      ctx.restore();
    }
    ctx.restore();

    // Outer Decorative Bezel Rim
    ctx.beginPath();
    ctx.arc(0, 0, radius + 8, 0, 2 * Math.PI);
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#2B1E16';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius + 15, 0, 2 * Math.PI);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FBBF24';
    ctx.stroke();

    // Decorative Bezel Rivet Dots
    const numDots = Math.max(numSegments * 2, 20);
    for (let d = 0; d < numDots; d++) {
      const dotAngle = (d * 2 * Math.PI) / numDots;
      const dx = Math.cos(dotAngle) * (radius + 8);
      const dy = Math.sin(dotAngle) * (radius + 8);
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, 2 * Math.PI);
      ctx.fillStyle = d % 2 === 0 ? '#FBBF24' : '#FFFFFF';
      ctx.fill();
    }

    // Center Hub Backing
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, 2 * Math.PI);
    ctx.fillStyle = '#2B1E16';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FBBF24';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, 2 * Math.PI);
    ctx.fillStyle = '#FF8A3D';
    ctx.fill();

    ctx.restore();
  };

  useEffect(() => {
    drawWheel(currentRotation);
  }, [items, currentRotation]);

  // Execute spinning animation
  useEffect(() => {
    if (!isSpinning) return;

    let startTime: number | null = null;
    const spinDuration = 3800; // ms
    const initialSpeed = 25; // initial radians per frame
    let lastTickAngle = rotationRef.current;

    // Find winner target angle
    let targetAngleIndex = 0;
    if (selectedWinner) {
      const idx = candidates.findIndex((c) => c.place_id === selectedWinner.place_id);
      if (idx !== -1) targetAngleIndex = idx;
    } else {
      targetAngleIndex = Math.floor(Math.random() * numSegments);
    }

    // Pointer is at TOP (-Math.PI / 2)
    const pointerAngle = -Math.PI / 2;
    const targetSegmentCenter = targetAngleIndex * segmentAngle + segmentAngle / 2;
    const fullRotations = 6 * 2 * Math.PI; // 6 complete spins
    const finalTargetAngle = fullRotations + (pointerAngle - targetSegmentCenter);

    const startAngle = rotationRef.current % (2 * Math.PI);
    const totalRotationNeeded = finalTargetAngle - startAngle;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / spinDuration, 1);

      // Ease-out cubic curve
      const easeOut = 1 - Math.pow(1 - progress, 3.5);
      const currentAngle = startAngle + totalRotationNeeded * easeOut;

      rotationRef.current = currentAngle;
      setCurrentRotation(currentAngle);

      // Mechanical tick sound on crossing segment
      if (Math.abs(currentAngle - lastTickAngle) >= segmentAngle * 0.75) {
        soundFX.playTick();
        lastTickAngle = currentAngle;
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        // Spin finished!
        soundFX.playWin();
        triggerConfetti();
        onSpinEnd();
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isSpinning]);

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#FF8A3D', '#FFA559', '#F8B84E', '#FFFFFF'],
      });
    } catch {
      // Confetti optional
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center py-6">
      
      {/* Outer Glow Container */}
      <div className={`relative p-3.5 sm:p-4 rounded-full bg-gradient-to-b from-orange-200/60 via-amber-100/40 to-cream shadow-2xl transition-all duration-500 ${
        isSpinning ? 'ring-8 ring-amber-400/40 shadow-glow-warm' : 'ring-2 ring-orange-200/50'
      }`}>
        
        {/* Top Pointer Arrow with 3D Bevel Shadow */}
        <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[18px] border-l-transparent border-r-[18px] border-r-transparent border-t-[32px] border-t-darkbrown filter drop-shadow-lg">
          <div className="absolute -top-[31px] -left-[12px] w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[22px] border-t-amber-400" />
        </div>

        {/* Wheel Canvas */}
        <canvas
          ref={canvasRef}
          width={380}
          height={380}
          className="rounded-full shadow-inner max-w-[320px] max-h-[320px] sm:max-w-[380px] sm:max-h-[380px]"
        />

        {/* Center Spin Trigger Button (Direct click on wheel center) */}
        <button
          onClick={onSpinStart}
          disabled={isSpinning}
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-20 h-20 rounded-full bg-gradient-to-tr from-brand-600 via-amber-500 to-brand-500 text-white font-extrabold text-sm shadow-xl flex flex-col items-center justify-center transition-all border-4 border-white ${
            isSpinning ? 'animate-pulse scale-95' : 'hover:scale-108 active:scale-95 shadow-glow hover:shadow-glow-warm cursor-pointer'
          }`}
          title="แตะเพื่อหมุนวงล้อสุ่มร้านทันที"
        >
          {isSpinning ? (
            <RotateCw className="w-6 h-6 animate-spin" />
          ) : (
            <>
              <Sparkles className="w-5 h-5 mb-0.5 text-white drop-shadow-xs" />
              <span className="font-thai leading-none text-xs">สุ่มเลย!</span>
            </>
          )}
        </button>
      </div>

    </div>
  );
};

