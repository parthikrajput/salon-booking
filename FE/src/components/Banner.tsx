import type { ReactNode } from "react";
import { Photo } from "./Photo";

// Dark photo band at the top of a website page.
export function Banner({ title, eyebrow, text, image, large = false, children }: {
  title: string;
  eyebrow?: string;
  text?: string;
  image?: string | null;
  large?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className="on-dark relative isolate bg-charcoal text-ivory">
      <Photo src={image} dark className="absolute inset-0 -z-20 size-full" />
      {/* Keeps the words readable on any photo. */}
      {image && <div className="absolute inset-0 -z-10 bg-charcoal/75" />}
      <div className={`container-page ${large ? "py-20 sm:py-28" : "py-10 sm:py-14"}`}>
        <div className="max-w-2xl">
          {eyebrow && <p className="mb-3 text-sm tracking-widest text-brass uppercase">{eyebrow}</p>}
          <h1 className={large ? "text-4xl sm:text-5xl" : "text-title"}>{title}</h1>
          {text && <p className="mt-3 text-ivory/85">{text}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}
