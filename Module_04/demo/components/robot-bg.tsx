// Фоновый робот Vega: за карточками, полупрозрачный. Фон картинки вырезан (прозрачный), ночью чуть темнее.
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function RobotBg() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${base}/robot/vega.webp`} alt="" className="robot absolute right-[-25%] bottom-0 w-[150%] max-w-none opacity-30 md:right-0 md:w-[58vw] md:max-w-[860px] md:opacity-60" />
    </div>
  );
}
