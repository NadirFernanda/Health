"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, Search, CalendarDays, Wallet, User,
  ClipboardList, CreditCard, ChevronLeft, DoorOpen, PlusCircle,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const medicoNav: NavItem[] = [
  { href: "/medico",         label: "Início",   icon: Home },
  { href: "/medico/buscar",  label: "Buscar",   icon: Search },
  { href: "/medico/agenda",  label: "Agenda",   icon: CalendarDays },
  { href: "/medico/ganhos",  label: "Ganhos",   icon: Wallet },
  { href: "/medico/perfil",  label: "Perfil",   icon: User },
];

const clinicaNav: NavItem[] = [
  { href: "/clinica",            label: "Início",    icon: Home },
  { href: "/clinica/plantoes",   label: "Plantões",  icon: ClipboardList },
  { href: "/clinica/publicar",   label: "Publicar",  icon: PlusCircle },
  { href: "/clinica/faturacao",  label: "Faturação", icon: CreditCard },
  { href: "/clinica/conta",      label: "Conta",     icon: User },
];

const consultorioNav: NavItem[] = [
  { href: "/consultorio",            label: "Início",   icon: Home },
  { href: "/consultorio/salas",      label: "Salas",    icon: DoorOpen },
  { href: "/consultorio/faturacao",  label: "Ganhos",   icon: CreditCard },
  { href: "/consultorio/conta",      label: "Conta",    icon: User },
];

type Role = "medico" | "clinica" | "consultorio";

function getNavItems(role: Role) {
  return role === "medico" ? medicoNav : role === "clinica" ? clinicaNav : consultorioNav;
}

function isActive(pathname: string, href: string) {
  if (href.split("/").filter(Boolean).length === 1) return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

export function BottomNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const navItems = getNavItems(role);

  return (
    <nav aria-label="Navegação principal" className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-50 lg:hidden pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center py-2">
        {navItems.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 min-w-0 flex-col items-center gap-0.5 px-1 py-1 rounded-xl transition-colors ${
                active ? "text-[#0B3C74]" : "text-gray-400"
              }`}
            >
              <Icon size={22} strokeWidth={active ? 2 : 1.75} />
              <span className={`text-xs font-medium ${active ? "text-[#0B3C74]" : "text-gray-400"}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function SideNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const title = role === "medico" ? "do Profissional" : role === "clinica" ? "da Clínica" : "do Consultório";

  return (
    <aside className="hidden lg:flex lg:w-60 xl:w-64 shrink-0 sticky top-0 h-screen flex-col border-r border-gray-200 bg-white">
      <Link href="/" className="px-6 py-7 border-b border-gray-100">
        <span className="block text-xl font-bold text-[#0B3C74]">MedFreela</span>
        <span className="block mt-1 text-xs font-medium text-gray-500">Área {title}</span>
      </Link>
      <nav aria-label="Navegação principal" className="flex-1 px-3 py-5 space-y-1">
        {getNavItems(role).map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${active ? "bg-blue-50 text-[#0B3C74]" : "text-gray-600 hover:bg-gray-50 hover:text-[#0B3C74]"}`}
            >
              <Icon size={19} strokeWidth={active ? 2 : 1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <Link href="/support" className="mx-3 mb-5 rounded-xl px-4 py-3 text-sm text-gray-500 hover:bg-gray-50 hover:text-[#0B3C74]">Ajuda e suporte</Link>
    </aside>
  );
}

export function TopBar({
  titulo,
  back,
  onBack,
  actions,
}: {
  titulo?: string;
  back?: string;
  onBack?: () => void;
  actions?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3">
      {(back || onBack) && (
        onBack ? (
          <button type="button" onClick={onBack} aria-label="Voltar" className="flex h-11 w-11 items-center justify-center -ml-2 text-gray-500 hover:text-[#0B3C74] transition-colors">
            <ChevronLeft size={20} strokeWidth={2} />
          </button>
        ) : (
          <Link href={back!} aria-label="Voltar" className="flex h-11 w-11 items-center justify-center -ml-2 text-gray-500 hover:text-[#0B3C74] transition-colors">
            <ChevronLeft size={20} strokeWidth={2} />
          </Link>
        )
      )}
      {titulo && <h1 className="text-base font-semibold text-gray-900 flex-1">{titulo}</h1>}
      {!titulo && <div className="flex-1" />}
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
