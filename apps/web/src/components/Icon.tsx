// Basit çizgi ikon seti (emoji yerine, marka renginde)
const P: Record<string, string> = {
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M8.5 12l2.5 2.5 4.5-5",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2",
  team: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20c.5-3.5 3.2-6 6.5-6s6 2.5 6.5 6 M17 11a3 3 0 1 0-1-5.8 M18 14c2 .6 3.3 2.7 3.5 6",
  chart: "M4 20V10 M10 20V4 M16 20v-7 M22 20H2",
  phone: "M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z M11 18h2",
  calc: "M6 2h12a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z M8 6h8v4H8z M8 14h2 M14 14h2 M8 18h2 M14 18h2",
  arrow: "M5 12h14 M13 6l6 6-6 6",
};
export function Icon({ name, size = 24, color = "currentColor" }: { name: keyof typeof P; size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name]} />
    </svg>
  );
}
