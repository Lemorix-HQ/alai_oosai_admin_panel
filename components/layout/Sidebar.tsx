"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/src/actions/auth.actions";
import { useSession } from "@/src/session/SessionProvider";
import { visibleSections } from "@/src/config/navigation";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { can, user } = useSession();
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
        className={`fixed left-0 top-0 h-full w-64 flex flex-col z-50 bg-surface-container-lowest border-r border-outline-variant shadow-xl lg:shadow-md transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-6 py-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center font-black text-xl shrink-0 bg-primary text-on-primary shadow-sm"
            >
              AO
            </div>
            <div>
              <h1 className="text-2xl font-black text-primary tracking-tight leading-tight">
                Alai Oosai
              </h1>
              <p
                className="text-xs font-medium tracking-wider text-on-surface-variant"
              >
                Admin Portal
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-on-surface-variant"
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
                  className="px-4 pt-4 pb-2 text-[10px] font-bold uppercase tracking-widest text-outline"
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
                    className={`flex items-center px-4 py-3 transition-colors duration-200 text-sm font-medium border-l-4 ${
                      active
                        ? "bg-primary-container text-on-primary-container border-primary"
                        : "text-on-surface-variant border-transparent hover:bg-surface-container-low hover:text-on-surface"
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined mr-3 ${active ? "text-primary" : ""}`}
                    >
                      {item.icon}
                    </span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-outline-variant">
          <button
            onClick={handleLogout}
            className="w-full flex items-center px-4 py-3 rounded-lg transition-colors duration-200 text-sm font-medium cursor-pointer text-on-surface-variant hover:bg-error-container hover:text-error"
          >
            <span className="material-symbols-outlined mr-3">logout</span>
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
