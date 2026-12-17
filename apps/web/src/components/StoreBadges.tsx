// Google Play ve App Store indirme düğmeleri: bağlantı yönetim panelinden girilir, yoksa "Yakında"
function Badge({ href, top, name, icon }: { href: string; top: string; name: string; icon: React.ReactNode }) {
  const inner = (
    <>
      {icon}
      <span style={{ display: "grid", lineHeight: 1.15 }}><small style={{ fontSize: "0.68rem", opacity: 0.85 }}>{href ? top : "Yakında"}</small><b style={{ fontSize: "1.02rem" }}>{name}</b></span>
    </>
  );
  return href ? (
    <a className="store-badge" href={href} target="_blank" rel="noopener noreferrer" aria-label={`${name} uygulamasını indir`}>{inner}</a>
  ) : (
    <span className="store-badge is-soon" aria-label={`${name} yakında`}>{inner}</span>
  );
}
const Play = <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true"><path d="M1 1l12 11L1 23z" fill="#34d399" /><path d="M1 1l16 9-4 2z" fill="#60a5fa" /><path d="M1 23l16-9-4-2z" fill="#f87171" /><path d="M17 10l4 2-4 2-4-2z" fill="#fbbf24" /></svg>;
const Apple = <svg width="20" height="24" viewBox="0 0 20 24" aria-hidden="true" fill="#fff"><path d="M16.4 12.7c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1-3.2-1 .1-2.2.7-3 1.6-.6.7-1.2 1.9-1 3 1.1.1 2.3-.6 3-1.4z" /></svg>;

export function StoreBadges({ play, ios }: { play: string; ios: string }) {
  return (
    <div className="store-badges">
      <Badge href={play} top="Hemen indir" name="Google Play" icon={Play} />
      <Badge href={ios} top="App Store'dan indir" name="App Store" icon={Apple} />
    </div>
  );
}
