"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DoorOpen, Users, CreditCard, PlusCircle,
  ChevronRight, CheckCircle, ArrowRight,
} from "lucide-react";

const passos = [
  {
    icon: <DoorOpen size={40} strokeWidth={1.5} className="mf-icon-primary" />,
    titulo: "Bem-vindo ao MedFreela!",
    subtitulo: "Rentabilize as suas salas e consultórios",
    descricao:
      "Liste as suas salas para aluguer, defina preços por hora e receba reservas de médicos e outros profissionais de saúde.",
    itens: [
      "Publicação rápida de salas disponíveis",
      "Reservas online com acompanhamento do pagamento",
      "Gestão de disponibilidade no painel",
    ],
  },
  {
    icon: <Users size={40} strokeWidth={1.5} className="mf-icon-primary" />,
    titulo: "Quem reserva as suas salas?",
    subtitulo: "Profissionais verificados pela plataforma",
    descricao:
      "Profissionais com perfil verificado podem solicitar reservas. Acompanhe os pedidos e os estados das salas no painel.",
    itens: [
      "Médicos especialistas e clínicos gerais",
      "Todos os profissionais têm identidade verificada",
      "Sistema de avaliações após cada reserva",
    ],
  },
  {
    icon: <CreditCard size={40} strokeWidth={1.5} className="mf-icon-primary" />,
    titulo: "Receba sem complicações",
    subtitulo: "Transferência bancária com confirmação manual",
    descricao:
      "Acompanhe as transferências confirmadas manualmente, os rendimentos e o histórico de reservas no painel de faturação.",
    itens: [
      "Pagamento confirmado pela equipa antes da reserva",
      "Relatório mensal de rendimentos",
      "Recibos automáticos para o locatário",
    ],
  },
  {
    icon: <PlusCircle size={40} strokeWidth={1.5} className="mf-icon-primary" />,
    titulo: "Adicione a sua primeira sala",
    subtitulo: "Preencha os detalhes do seu espaço",
    descricao:
      "Preencha os dados da sala (tipo, equipamentos, preço por hora), publique e comece a receber reservas de imediato.",
    itens: [
      "Consultório, sala de exames, bloco operatório…",
      "Defina o preço por hora livremente",
      "Ative ou desative a disponibilidade quando quiser",
    ],
  },
];

export default function BoasVindasConsultorio() {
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
              onClick={() => router.push("/consultorio/salas/nova")}
              className="w-full bg-[#0B3C74] text-white font-bold py-4 rounded-2xl text-sm flex items-center justify-center gap-2"
            >
              Adicionar primeira sala <ArrowRight size={16} strokeWidth={2} />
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
                onClick={() => router.push("/consultorio")}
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
