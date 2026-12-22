const colors: Record<string, string> = {
  slate: "#94a3b8", blue: "#60a5fa", violet: "#a78bfa", amber: "#fbbf24", green: "#34d399", red: "#f87171",
};

export function stageColor(tone: string) {
  return colors[tone] ?? colors.slate;
}

export function StageBadge({ name, tone }: { name: string; tone: string }) {
  const c = stageColor(tone);
  return (
    <span className="rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ color: c, background: `${c}22` }}>
      {name}
    </span>
  );
}
