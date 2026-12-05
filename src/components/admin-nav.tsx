"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import {
  BarChart2, Stethoscope, Building2, Building, BadgeCheck, ClipboardList, Wallet, Headphones, AlertTriangle,
  Users, ChevronLeft, ChevronDown, CreditCard, ArrowDownToLine, TrendingUp, Contact2, Activity, type LucideIcon,
} from "lucide-react";
import type { AdminModule, AccessLevel } from "@/lib/admin-permissions";

const navItems: { href: string; label: string; icon: LucideIcon; module: AdminModule; exact?: boolean }[] = [
  { href: "/admin",                 label: "Dashboard",      icon: BarChart2,    module: "dashboard", exact: true },
  { href: "/admin/funil",           label: "Funil",          icon: TrendingUp,   module: "dashboard" },
  { href: "/admin/pessoas",          label: "Utilizadores", icon: Contact2,  module: "profissionais" },
  { href: "/admin/medicos",         label: "Profissionais",  icon: Stethoscope, module: "profissionais" },
  { href: "/admin/verificacao",     label: "Verificação",    icon: BadgeCheck, module: "profissionais" },
  { href: "/admin/clinicas",        label: "Clínicas",       icon: Building2,   module: "profissionais" },
  { href: "/admin/consultorios",    label: "Consultórios",   icon: Building,    module: "profissionais" },
  { href: "/admin/plantoes",        label: "Plantões",       icon: ClipboardList, module: "plantoes" },
  { href: "/admin/transacoes",      label: "Finanças",      icon: Wallet,          module: "financeiro" },
  { href: "/admin/pagamentos",      label: "Pagamentos",    icon: CreditCard,      module: "financeiro" },
  { href: "/admin/reconciliacao",    label: "Reconciliação", icon: Wallet,          module: "financeiro" },
  { href: "/admin/carteiras",       label: "Carteiras",     icon: Wallet,          module: "financeiro" },
  { href: "/admin/saques",          label: "Levantamentos", icon: ArrowDownToLine, module: "financeiro" },
  { href: "/admin/fluxo-caixa",    label: "Fluxo de Caixa", icon: TrendingUp,     module: "financeiro" },
  { href: "/admin/disputas",        label: "Disputas",       icon: AlertTriangle, module: "disputas" },
  { href: "/admin/support",         label: "Suporte",        icon: Headphones,  module: "suporte" },
  { href: "/admin/admins",          label: "Admins",         icon: Users,       module: "admins" },
  { href: "/admin/equipa",          label: "Equipa",         icon: Activity,    module: "admins" },
];

export function AdminNav({ accessibleModules }: { accessibleModules: Partial<Record<AdminModule, AccessLevel>> }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const navItemsToShow = navItems.filter((item) => {
    const level = accessibleModules[item.module] ?? "none";
    return level !== "none";
  });
  const currentItem = navItemsToShow.find((item) => item.exact ? pathname === item.href : pathname.startsWith(item.href));

  return (
    <>
    <header className="bg-[#062855] text-white shrink-0 shadow-lg lg:hidden">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="bg-white rounded-lg px-2 py-1 shadow">
            <img
              src="/Imagens/LOGO_MED_FREELA.png"
              alt="MedFreela"
              className="object-contain h-8 w-auto"
            />
          </div>
          <div>
            <p className="font-bold text-xs leading-tight tracking-widest text-white/80">PAINEL DE GESTÃO</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="flex items-center gap-1 text-white/50 hover:text-white/80 text-xs transition-colors border border-white/10 px-2.5 py-1 rounded-lg"
          >
            <ChevronLeft size={13} strokeWidth={2} />
            App
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="text-white/40 hover:text-red-400 text-xs transition-colors border border-white/10 hover:border-red-400/30 px-2.5 py-1 rounded-lg"
            >
              Sair
            </button>
          </form>
        </div>
      </div>

      <button
        type="button"
        aria-expanded={menuOpen}
        aria-controls="admin-mobile-nav"
        onClick={() => setMenuOpen((open) => !open)}
        className="flex w-full min-h-12 items-center justify-between px-4 py-3 text-sm font-semibold"
      >
        <span>{currentItem?.label ?? "Menu de gestão"}</span>
        <ChevronDown size={18} className={`transition-transform ${menuOpen ? "rotate-180" : ""}`} />
      </button>
      <nav id="admin-mobile-nav" aria-label="Navegação administrativa" className={`${menuOpen ? "grid" : "hidden"} max-h-[70vh] grid-cols-2 gap-1 overflow-y-auto border-t border-white/10 p-3`}>
        {navItemsToShow.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
              className={`flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? "text-white bg-white/15"
                  : "text-white/70 hover:text-white hover:bg-white/10"
              }`}
            >
              <Icon size={14} strokeWidth={1.75} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
    <aside className="hidden lg:flex lg:w-64 xl:w-72 shrink-0 sticky top-0 h-screen flex-col bg-[#062855] text-white">
      <Link href="/admin" className="px-6 py-7 border-b border-white/10">
        <span className="block text-xl font-bold">MedFreela</span>
        <span className="block mt-1 text-xs tracking-widest text-white/60">PAINEL DE GESTÃO</span>
      </Link>
      <nav aria-label="Navegação administrativa" className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItemsToShow.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${active ? "bg-white/15 text-white" : "text-white/65 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon size={17} strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3 flex gap-2">
        <Link href="/" className="flex-1 rounded-lg px-3 py-2 text-center text-sm text-white/70 hover:bg-white/10">App</Link>
        <form action={logoutAction} className="flex-1">
          <button type="submit" className="w-full rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10">Sair</button>
        </form>
      </div>
    </aside>
    </>
  );
}
