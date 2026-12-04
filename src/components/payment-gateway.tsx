"use client";

import { Landmark, Clock, AlertTriangle } from "lucide-react";

export type MetodoPagamento = "TRANSFERENCIA_BANCARIA" | "MULTICAIXA_EXPRESS" | "TPA";

function formatAOA(value: number) {
  return new Intl.NumberFormat("pt-AO").format(value) + " AOA";
}

export function MetodoPagamentoSelector({
  value,
  onChange,
}: {
  value: MetodoPagamento;
  onChange: (method: MetodoPagamento) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Método de pagamento</p>
      <button
        type="button"
        onClick={() => onChange("TRANSFERENCIA_BANCARIA")}
        aria-pressed={value === "TRANSFERENCIA_BANCARIA"}
        className="w-full flex items-center gap-3 p-3 rounded-xl border-2 border-[#0B3C74] bg-blue-50 text-left"
      >
        <Landmark size={20} strokeWidth={1.75} className="text-[#0B3C74]" />
        <span>
          <span className="block font-semibold text-sm text-gray-900">Transferência bancária</span>
          <span className="block text-xs text-gray-500">Confirmação manual após verificação do pagamento</span>
        </span>
      </button>
      <p className="text-xs text-gray-500">
        Multicaixa Express e TPA estão temporariamente indisponíveis.
      </p>
    </div>
  );
}

export function TransferenciaBancariaInfo({
  pagamentoId,
  valor,
  onVerPlantoes,
}: {
  pagamentoId: string;
  valor: number;
  onVerPlantoes: () => void;
}) {
  const nib = process.env.NEXT_PUBLIC_PAYMENT_BANK_NIB;
  const titular = process.env.NEXT_PUBLIC_PAYMENT_BANK_HOLDER;
  const banco = process.env.NEXT_PUBLIC_PAYMENT_BANK_NAME;

  return (
    <div className="space-y-4">
      <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4 text-sm text-[#0B3C74] leading-5">
        <p className="font-bold mb-1">Aguarda confirmação do pagamento</p>
        <p>O serviço ficará disponível depois de a equipa confirmar a transferência.</p>
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-2">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Resumo</p>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Total a pagar</span>
          <span className="font-bold text-[#0B3C74]">{formatAOA(valor)}</span>
        </div>
        <p className="text-xs text-gray-500">
          Referência: <strong className="font-mono">{pagamentoId.slice(-10).toUpperCase()}</strong>
        </p>
      </div>
      {nib && titular && banco ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-2">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Dados para transferência</p>
          <p className="text-sm text-gray-700">NIB: <strong>{nib}</strong></p>
          <p className="text-xs text-gray-500">Banco: {banco} · Titular: {titular}</p>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900">
          Os dados bancários estão indisponíveis. Confirma-os com
          {" "}<a className="underline font-semibold" href="mailto:suporte@medfreela.ao">suporte@medfreela.ao</a>
          {" "}antes de efectuar qualquer transferência.
        </div>
      )}
      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3 flex items-start gap-2 text-xs text-blue-700">
        <Clock size={13} strokeWidth={2} className="shrink-0 mt-0.5" />
        O estado do pagamento será actualizado após verificação pela equipa.
      </div>
      <button onClick={onVerPlantoes} className="w-full bg-[#0B3C74] text-white font-bold py-4 rounded-2xl">
        Ver os meus plantões
      </button>
    </div>
  );
}

// Keeps existing pending records understandable without collecting card data.
export function SimulatedPaymentGateway({
  pagamentoId,
}: {
  pagamentoId: string;
  metodo: "MULTICAIXA_EXPRESS" | "TPA";
  valor: number;
  onSucesso: (message: string) => void;
  onErro: (message: string) => void;
}) {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900">
      <div className="flex items-center gap-2 font-bold">
        <AlertTriangle size={18} /> Pagamento automático indisponível
      </div>
      <p className="mt-2">
        Nenhum valor foi cobrado. Contacte
        {" "}<a href="mailto:suporte@medfreela.ao" className="underline font-semibold">suporte@medfreela.ao</a>
        {" "}e indique a referência do pagamento para receber instruções.
      </p>
      <p className="mt-2 font-mono text-xs">Referência: {pagamentoId.slice(-10).toUpperCase()}</p>
    </div>
  );
}
