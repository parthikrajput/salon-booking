import { Logo } from "./Logo";

export function SiteFooter({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  return (
    <footer className="bg-charcoal text-ivory">
      <div className="container-page flex flex-col items-center gap-2 py-8 text-center">
        <Logo name={name} logoUrl={logoUrl} />
        <p className="text-sm text-ivory/70">© {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
