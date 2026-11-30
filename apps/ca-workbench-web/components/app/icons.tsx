import type { ReactNode } from "react";

/** One drawn set: 20px grid, 1.75 stroke, round caps. Decorative; the label next to each carries the name. */
function Icon({ children }: { children: ReactNode }) {
  return <svg className="icon" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
}

export const ClientsIcon = () => <Icon><circle cx="7.5" cy="7" r="2.75" /><path d="M2.5 16.25c.4-2.6 2.4-4 5-4s4.6 1.4 5 4" /><path d="M13 4.6a2.7 2.7 0 0 1 0 4.9M14.2 12.5c1.9.4 3 1.7 3.3 3.75" /></Icon>;
export const BooksIcon = () => <Icon><path d="M4.5 3.5h8.25a1.75 1.75 0 0 1 1.75 1.75v11.25H6.25A1.75 1.75 0 0 1 4.5 14.75V3.5Z" /><path d="M4.5 14.75a1.75 1.75 0 0 1 1.75-1.75h8.25M7.5 6.5h4" /></Icon>;
export const TallyIcon = () => <Icon><path d="M5 2.75h10v14.5l-2.5-1.5-2.5 1.5-2.5-1.5L5 17.25V2.75Z" /><path d="M7.75 7h4.5M7.75 10h4.5" /></Icon>;
export const OwnerIcon = () => <Icon><path d="M3 8.25 4.4 3.75h11.2L17 8.25" /><path d="M3 8.25a2.33 2.33 0 0 0 4.67 0 2.33 2.33 0 0 0 4.66 0 2.33 2.33 0 0 0 4.67 0" /><path d="M4.25 10.5v6.75h11.5V10.5M8.25 17.25v-3.5h3.5v3.5" /></Icon>;
export const ImpactIcon = () => <Icon><path d="M3 16.5h14" /><path d="M5.25 16.5V10.5M10 16.5V4.5M14.75 16.5V8" /></Icon>;
export const SearchIcon = () => <Icon><circle cx="9" cy="9" r="5.25" /><path d="m13 13 3.75 3.75" /></Icon>;
export const SunIcon = () => <Icon><circle cx="10" cy="10" r="3.25" /><path d="M10 2.5v1.75M10 15.75v1.75M2.5 10h1.75M15.75 10h1.75M4.7 4.7l1.25 1.25M14.05 14.05l1.25 1.25M4.7 15.3l1.25-1.25M14.05 5.95l1.25-1.25" /></Icon>;
export const MoonIcon = () => <Icon><path d="M16.25 11.6A6.5 6.5 0 0 1 8.4 3.75a6.5 6.5 0 1 0 7.85 7.85Z" /></Icon>;
export const SignOutIcon = () => <Icon><path d="M8 3.5H5.25A1.75 1.75 0 0 0 3.5 5.25v9.5c0 .97.78 1.75 1.75 1.75H8" /><path d="M12.5 6.5 16 10l-3.5 3.5M16 10H8" /></Icon>;
export const MenuIcon = () => <Icon><path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13" /></Icon>;
export const CloseIcon = () => <Icon><path d="m5 5 10 10M15 5 5 15" /></Icon>;
export const SidebarIcon = ({ collapsed }: { collapsed: boolean }) => <Icon><rect x="2.75" y="3.75" width="14.5" height="12.5" rx="2" /><path d="M7.75 3.75v12.5" />{collapsed ? <path d="m11.25 8 2 2-2 2" /> : <path d="m13.25 8-2 2 2 2" />}</Icon>;
export const ShieldIcon = () => <Icon><path d="M10 2.75 16 5v4.6c0 3.5-2.3 6-6 7.65-3.7-1.65-6-4.15-6-7.65V5l6-2.25Z" /><path d="m7.5 9.9 1.8 1.8 3.2-3.5" /></Icon>;
