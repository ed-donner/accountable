import type { ReactNode } from "react";
import { NavLink, Outlet } from "react-router";
import { Toaster } from "sonner";

import { useLanguage } from "../lib/language";
import { useToday } from "../lib/useToday";
import { ConnectionMessage } from "./ConnectionMessage";
import { Icon, type IconName } from "./Icon";
import type { Texts } from "../texts/en";
import { UserMenu } from "./UserMenu";

const SECTIONS: { to: string; icon: IconName & keyof Texts["shell"]["sections"] }[] = [
  { to: "/", icon: "dashboard" },
  { to: "/organizations", icon: "organizations" },
  { to: "/contacts", icon: "contacts" },
  { to: "/deals", icon: "deals" },
  { to: "/pipeline", icon: "pipeline" },
];

/** The top bar and the page under it. The search box comes from App.tsx, because it knows about records. */
export function Shell({ search }: { search: ReactNode }) {
  const today = useToday();
  const { texts, format } = useLanguage();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-5 mt-3 flex h-14 flex-none items-center gap-7 rounded-panel bg-panel pr-[18px] pl-5">
        <div className="text-[19px] leading-6 font-semibold">Accountable</div>
        <nav aria-label={texts.shell.sectionsLabel} className="flex gap-0.5">
          {SECTIONS.map(({ to, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex h-9 items-center gap-[7px] rounded-control px-3 font-medium ${
                  isActive ? "bg-sea-green font-semibold text-midnight" : "hover:bg-page"
                }`
              }
            >
              <Icon name={icon} size={17} />
              {texts.shell.sections[icon]}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {search}
          <span className="num text-[13px] text-muted">{format.date(today)}</span>
          <UserMenu />
        </div>
      </header>
      <ConnectionMessage />
      <main className="flex min-h-0 flex-1 flex-col">
        <Outlet />
      </main>
      <Toaster
        position="bottom-center"
        containerAriaLabel={texts.shell.notifications}
        toastOptions={{ className: "font-sans" }}
      />
    </div>
  );
}
