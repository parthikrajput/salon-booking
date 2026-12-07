// A photo, or a plain placeholder until the owner uploads one.
export function Photo({ src, alt = "", className = "", dark = false }: {
  src?: string | null;
  alt?: string;
  className?: string;
  dark?: boolean;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
  }
  const tone = dark ? "from-charcoal via-charcoal to-brass-deep" : "from-line to-ivory";
  return <div aria-hidden="true" className={`bg-linear-to-br ${tone} ${className}`} />;
}
