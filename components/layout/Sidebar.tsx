"use client";

import Link from "next/link";
import BrandMark from "@/components/ui/BrandMark";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/src/actions/auth.actions";
import { useSession } from "@/src/session/SessionProvider";
import { visibleSections } from "@/src/config/navigation";
import { useCorrectionCounts } from "@/hooks/useOffice";
import { P } from "@/src/session/permissions";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { can, user } = useSession();
  const counts = useCorrectionCounts(can(P.register.correctReview) || can(P.register.correctApprove));
  const waiting = counts.data?.data?.waiting_for_me ?? 0;
  const sections = visibleSections(can, user?.account_type === "super_admin");

  async function handleLogout() {
    localStorage.clear();
    sessionStorage.clear();
    await logoutAction();
  }

  function isActive(href: string, exact?: boolean) {
    if (href === "/" || exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <>
      {/* Scrim — mobile only */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-scrim lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-full w-64 flex flex-col z-50 bg-sidebar text-sidebar-fg shadow-xl lg:shadow-lg transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-6 py-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandMark size={40} />
            <div>
              <h1 className="text-2xl font-black text-sidebar-fg tracking-tight leading-tight">
                Alai Oosai
              </h1>
              <p
                className="text-xs font-medium tracking-wider text-sidebar-fg-muted"
              >
                Admin Portal
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-sidebar-fg-muted"
            aria-label="Close menu"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto pb-4">
          {sections.map((section, i) => (
            <div key={section.title ?? `section-${i}`} className="mb-2">
              {section.title && (
                <p
                  className="px-4 pt-4 pb-2 text-[10px] font-bold uppercase tracking-widest text-sidebar-fg-muted opacity-80"
                >
                  {section.title}
                </p>
              )}
              {section.items.map((item) => {
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`flex items-center px-4 py-3 transition-colors duration-200 text-sm font-medium border-l-4 rounded-r-lg ${
                      active
                        ? "bg-sidebar-active text-sidebar-fg border-sidebar-accent"
                        : "text-sidebar-fg-muted border-transparent hover:bg-sidebar-hover hover:text-sidebar-fg"
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined mr-3 ${active ? "text-sidebar-accent" : ""}`}
                    >
                      {item.icon}
                    </span>
                    {item.label}
                    {item.badge === "corrections" && waiting > 0 && (
                      <span
                        className="ml-auto rounded-full px-2 py-0.5 text-xs font-bold"
                        style={{ backgroundColor: "var(--primary-container)", color: "var(--on-primary-container)" }}
                      >
                        <span className="sr-only">காத்திருப்பவை / Waiting: </span>{waiting}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-sidebar-hover">
          <button
            onClick={handleLogout}
            className="w-full flex items-center px-4 py-3 rounded-lg transition-colors duration-200 text-sm font-medium cursor-pointer text-sidebar-fg-muted hover:bg-sidebar-hover hover:text-sidebar-fg"
          >
            <span className="material-symbols-outlined mr-3">logout</span>
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
