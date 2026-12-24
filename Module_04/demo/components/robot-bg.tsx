// Фоновый робот: за карточками, полупрозрачный. Днём — «Vega» (картинка), ночью — нарисованный в коде.
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function RobotBg() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${base}/robot/vega.jpg`} alt="" className="robot-light absolute right-[-30%] bottom-0 w-[150%] max-w-none opacity-30 md:right-0 md:w-[58vw] md:max-w-[860px] md:opacity-60" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${base}/robot/robot-dark.svg`} alt="" className="robot-dark absolute right-[-20%] bottom-0 w-[110%] max-w-none opacity-35 md:right-0 md:w-[44vw] md:max-w-[620px] md:opacity-70" />
    </div>
  );
}
