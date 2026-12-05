import { BottomNav, SideNav } from "@/components/nav";
import ImpersonationBanner from "@/components/impersonation-banner";

export default function ConsultorioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f7f8fa] lg:flex">
      <SideNav role="consultorio" />
      <div className="min-w-0 flex-1">
        <ImpersonationBanner />
        <main className="mx-auto w-full max-w-6xl lg:py-6">{children}</main>
        <div className="h-[calc(4rem+env(safe-area-inset-bottom))] lg:hidden" />
      </div>
      <BottomNav role="consultorio" />
    </div>
  );
}
