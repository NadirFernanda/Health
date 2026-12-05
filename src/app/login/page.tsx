import LoginForm from "./login-form";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export const metadata = { title: "Entrar — Medfreela" };

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-sm">

        {/* Voltar */}
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-slate-500 hover:text-[#0B3C74] text-sm transition-colors"
          >
            <ChevronLeft size={16} strokeWidth={2} />
            Página inicial
          </Link>
        </div>

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-block bg-white rounded-2xl px-6 py-4 mb-2">
            <img
              src="/Imagens/LOGO_MED_FREELA.png"
              alt="MedFreela"
              className="object-contain h-20 w-auto"
            />
          </div>
          <p className="text-slate-500 text-sm mt-3">Gestão de Plantões Médicos · Angola</p>
        </div>

        {/* Card de login */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
          <h2 className="text-[#0B3C74] font-bold text-lg mb-1">Bem-vindo de volta</h2>
          <p className="text-slate-600 text-sm mb-6">Entre com o seu e-mail e palavra-passe</p>

          <LoginForm searchParams={searchParams} />
        </div>

        {/* Criar conta */}
        <p className="text-center text-sm text-slate-600 mt-5">
          Não tem conta?{" "}
          <a href="/registar" className="text-[#0B3C74] font-semibold hover:underline transition-colors">
            Criar conta gratuita
          </a>
        </p>

        <div className="flex justify-center gap-3 text-xs text-slate-500 mt-4">
          <Link href="/legal/privacidade" className="hover:text-[#0B3C74] transition-colors">Privacidade</Link>
          <span>·</span>
          <Link href="/legal/termos" className="hover:text-[#0B3C74] transition-colors">Termos</Link>
          <span>·</span>
          <span>Medfreela © 2026</span>
        </div>
      </div>
    </div>
  );
}
