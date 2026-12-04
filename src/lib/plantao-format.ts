export interface Plantao {
  id: string;
  clinica: {
    nome: string;
    cidade: string;
    provincia: string;
    verified: boolean;
    logo: string;
  } | null;
  tipoProfissional: "MEDICO" | "ENFERMEIRO" | "TECNICO_SAUDE" | "OUTRO";
  especialidade: string;
  dataInicio: string;
  dataFim: string;
  valorKwanzas: number;
  vagas: number;
  vagasPreenchidas: number;
  estado: string;
  equipamentos: Record<string, boolean>;
  descricao: string;
  candidatos?: number;
}

export function formatAOA(valor: number): string {
  return new Intl.NumberFormat("pt-AO").format(valor) + " AOA";
}

export function formatData(isoString: string): string {
  return new Date(isoString).toLocaleDateString("pt-AO", {
    weekday: "short", day: "2-digit", month: "short", year: "numeric",
  });
}

export function formatHora(isoString: string): string {
  return new Date(isoString).toLocaleTimeString("pt-AO", { hour: "2-digit", minute: "2-digit" });
}

export function calcularDuracao(inicio: string, fim: string): string {
  const diff = Math.abs((new Date(fim).getTime() - new Date(inicio).getTime()) / 3600000);
  return `${diff % 1 === 0 ? diff : diff.toFixed(1)}h`;
}
