"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2, Users, CreditCard, BadgeCheck,
  ChevronRight, CheckCircle, ArrowRight,
} from "lucide-react";

const passos = [
  {
    icon: <Building2 size={40} strokeWidth={1.5} className="mf-icon-primary" />,
    titulo: "Bem-vinda ao MedFreela!",
    subtitulo: "A plataforma de gestão de plantões",
    descricao:
      "Publique vagas de plantão, encontre profissionais verificados e gira todos os contratos e pagamentos numa única plataforma.",
    itens: [
      "Publicação rápida de vagas de plantão",
      "Base de médicos e enfermeiros verificados",
      "Contratos e acompanhamento de pagamentos",
    ],
  },
  {
    icon: <Users size={40} strokeWidth={1.5} className="mf-icon-primary" />,
    titulo: "Encontre os melhores profissionais",
    subtitulo: "Filtre por especialidade, zona e rating",
    descricao:
      "Aceda à nossa base de profissionais de saúde verificados. Veja perfis, avaliações e histórico de plantões antes de contratar.",
    itens: [
      "Médicos, Enfermeiros e Técnicos de Saúde",
      "Perfis com carteira profissional verificada",
      "Sistema de avaliações e rating",
    ],
  },
  {
    icon: <CreditCard size={40} strokeWidth={1.5} className="mf-icon-primary" />,
    titulo: "Pagamentos simplificados",
    subtitulo: "Transferência bancária com confirmação manual",
    descricao:
      "Registe a transferência bancária e acompanhe a confirmação manual no painel. A integração automática com um parceiro de pagamentos ainda está em preparação.",
    itens: [
      "Estado da transferência visível no painel",
      "Valor por profissional e total claros antes de publicar",
      "Relatórios de faturação mensais",
    ],
  },
  {
    icon: <BadgeCheck size={40} strokeWidth={1.5} className="mf-icon-primary" />,
    titulo: "Comece a publicar agora",
    subtitulo: "Preencha os detalhes da vaga",
    descricao:
      "Preencha os dados da vaga, defina o valor e publique. Os profissionais verificados vão receber notificações e poderão candidatar-se de imediato.",
    itens: [
      "Formulário simples e rápido",
      "Candidaturas acompanhadas no painel",
      "Aceite o candidato ideal com um clique",
    ],
  },
];

export default function BoasVindasClinica() {
  const [passo, setPasso] = useState(0);
  const router = useRouter();
  const atual = passos[passo];
  const ultimo = passo === passos.length - 1;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Apresentação */}
      <div className="bg-white px-6 pt-14 pb-14 flex flex-col items-center text-center">
        <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mb-5">
          {atual.icon}
        </div>
        <h1 className="text-[#0B3C74] font-black text-2xl leading-tight mb-2">{atual.titulo}</h1>
        <p className="text-slate-600 text-sm">{atual.subtitulo}</p>
      </div>

      {/* Conteúdo */}
      <div className="flex-1 px-5">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5 mb-4">
          <p className="text-gray-600 text-sm leading-6 mb-4">{atual.descricao}</p>
          <div className="space-y-2">
            {atual.itens.map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-gray-700">
                <CheckCircle size={16} strokeWidth={2} className="mf-icon-primary shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>

        {/* Indicadores de passo */}
        <div className="flex justify-center gap-2 mb-5">
          {passos.map((_, i) => (
            <div
              key={i}
              className={`rounded-full transition-all duration-300 ${
                i === passo ? "w-6 h-2 bg-[#0B3C74]" : "w-2 h-2 bg-gray-200"
              }`}
            />
          ))}
        </div>

        {/* Botões */}
        <div className="space-y-2.5">
          {ultimo ? (
            <button
              onClick={() => router.push("/clinica/publicar")}
              className="w-full bg-[#0B3C74] text-white font-bold py-4 rounded-2xl text-sm flex items-center justify-center gap-2"
            >
              Publicar primeiro plantão <ArrowRight size={16} strokeWidth={2} />
            </button>
          ) : (
            <>
              <button
                onClick={() => setPasso((p) => p + 1)}
                className="w-full bg-[#0B3C74] text-white font-bold py-4 rounded-2xl text-sm flex items-center justify-center gap-2"
              >
                Próximo <ChevronRight size={16} strokeWidth={2} />
              </button>
              <button
                onClick={() => router.push("/clinica")}
                className="w-full text-gray-400 text-sm py-2 font-medium"
              >
                Saltar introdução
              </button>
            </>
          )}
        </div>

        {passo > 0 && (
          <button
            onClick={() => setPasso((p) => p - 1)}
            className="w-full text-center text-xs text-gray-300 mt-3 py-1"
          >
            Passo anterior
          </button>
        )}
      </div>

      <div className="h-8" />
    </div>
  );
}
