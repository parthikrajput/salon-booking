"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { Alert } from "@/components/ui/Alert";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { checkAdmin } from "@/lib/api";
import { getSupabase } from "@/lib/supabase";

const groups: { name: string; pages: { href: string; label: string; icon: IconName }[] }[] = [
  { name: "Daily", pages: [
    { href: "/admin", label: "Dashboard", icon: "dashboard" },
    { href: "/admin/bookings", label: "Bookings", icon: "calendar" },
  ] },
  { name: "Salon", pages: [
    { href: "/admin/services", label: "Services", icon: "scissors" },
    { href: "/admin/staff", label: "Staff", icon: "users" },
    { href: "/admin/timings", label: "Timings", icon: "clock" },
  ] },
  { name: "Website", pages: [
    { href: "/admin/offers", label: "Offers", icon: "tag" },
    { href: "/admin/content", label: "Website content", icon: "image" },
  ] },
  { name: "Safety", pages: [{ href: "/admin/blocked", label: "Blocked numbers", icon: "ban" }] },
];

// This guard only decides what to show. The backend checks every admin request itself.
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<"checking" | "ready" | "unavailable">("checking");
  // Remembering the page the menu was opened on closes it after navigation.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const title = groups.flatMap((g) => g.pages).find((p) => p.href === pathname)?.label ?? "Admin";

  const verify = useCallback(async () => {
    const supabase = getSupabase();
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    if (!supabase || !session) {
      router.replace("/admin/login");
      return;
    }
    const result = await checkAdmin(session.access_token);
    if (result === "denied") {
      await supabase.auth.signOut({ scope: "local" });
      router.replace("/admin/login");
      return;
    }
    setState(result === "ok" ? "ready" : "unavailable");
  }, [router]);

  useEffect(() => {
    void verify();
    const listener = getSupabase()?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/admin/login");
    });
    return () => listener?.data.subscription.unsubscribe();
  }, [router, verify]);

  if (state === "checking") {
    return <div className="mx-auto max-w-md p-8"><Skeleton label="Checking your login" /></div>;
  }
  if (state === "unavailable") {
    return (
      <div className="mx-auto max-w-md p-8">
        <Alert
          type="danger"
          action={<button type="button" className="btn-secondary" onClick={() => { setState("checking"); void verify(); }}>Try again</button>}
        >
          Cannot reach the server.
        </Alert>
      </div>
    );
  }

  return (
    <div className="ds-admin min-h-dvh lg:flex">
      <aside id="admin-menu" className={`on-dark w-full shrink-0 bg-charcoal p-3 text-ivory lg:block lg:w-60 ${open ? "block" : "hidden"}`}>
        <div className="px-2 py-2"><Logo name="Salon admin" /></div>
        <nav aria-label="Admin">
          {groups.map((group) => (
            <div key={group.name} className="mt-3">
              <p className="px-3 text-xs text-ivory/60">{group.name}</p>
              <ul>
                {group.pages.map((page) => (
                  <li key={page.href}>
                    <Link
                      href={page.href}
                      onClick={() => setOpenOn(null)}
                      aria-current={pathname === page.href ? "page" : undefined}
                      className="flex min-h-11 items-center gap-3 rounded-control px-3 text-sm hover:bg-ivory/10 aria-[current=page]:bg-brass aria-[current=page]:font-semibold aria-[current=page]:text-charcoal"
                    >
                      <Icon name={page.icon} />{page.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex min-h-16 items-center gap-2 border-b border-line bg-white px-4 sm:px-6">
          <button
            type="button"
            aria-expanded={open}
            aria-controls="admin-menu"
            aria-label="Admin menu"
            onClick={() => setOpenOn(open ? null : pathname)}
            className="-ml-2 flex min-h-11 min-w-11 items-center justify-center lg:hidden"
          >
            <Icon name={open ? "close" : "menu"} />
          </button>
          <h1 className="min-w-0 flex-1 text-xl">{title}</h1>
          <button
            type="button"
            onClick={() => void getSupabase()?.auth.signOut({ scope: "local" })}
            className="btn-secondary shrink-0 px-3 whitespace-nowrap"
          >
            <Icon name="logout" />Log out
          </button>
        </header>
        <main className="max-w-5xl p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
