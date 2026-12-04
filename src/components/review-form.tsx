"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { TopBar } from "@/components/nav";

type ReviewPayload = {
  salaId?: string;
  plantaoId?: string;
  alvoClinicaId?: string;
  alvoMedicoId?: string;
  tipo: "SALA" | "TURNO";
};

export function ReviewForm({
  title,
  subject,
  detail,
  backHref,
  payload,
}: {
  title: string;
  subject: string;
  detail: string;
  backHref: string;
  payload: ReviewPayload;
}) {
  const router = useRouter();
  const [estrelas, setEstrelas] = useState(0);
  const [comentario, setComentario] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit() {
    if (estrelas < 1 || loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/avaliacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, estrelas, comentario: comentario.trim() }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Não foi possível guardar a avaliação.");
        return;
      }
      setDone(true);
    } catch {
      setError("Erro de ligação. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <TopBar titulo={title} back={backHref} />
      <div className="mx-auto max-w-lg space-y-5 px-4 py-6">
        <div className="rounded-2xl border border-gray-100 bg-white p-4">
          <p className="font-semibold text-gray-900">{subject}</p>
          <p className="mt-1 text-sm text-gray-500">{detail}</p>
        </div>
        {done ? (
          <div role="status" className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
            <Star className="mx-auto text-yellow-500 fill-yellow-500" size={35} />
            <h1 className="mt-3 font-bold text-gray-900">Avaliação enviada</h1>
            <p className="mt-1 text-sm text-gray-600">Obrigado pelo seu feedback.</p>
            <button onClick={() => router.push(backHref)} className="mt-5 rounded-xl bg-[#0B3C74] px-5 py-3 text-sm font-semibold text-white">
              Voltar
            </button>
          </div>
        ) : (
          <>
            <fieldset className="rounded-2xl border border-gray-100 bg-white p-5">
              <legend className="px-2 text-sm font-semibold text-gray-700">Como avalia esta experiência?</legend>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setEstrelas(value)}
                    aria-label={`${value} estrela${value > 1 ? "s" : ""}`}
                    aria-pressed={estrelas === value}
                    className="rounded-lg p-1 focus-visible:outline-2 focus-visible:outline-[#0B3C74]"
                  >
                    <Star size={32} className={value <= estrelas ? "fill-yellow-400 text-yellow-400" : "text-gray-300"} />
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="rounded-2xl border border-gray-100 bg-white p-4">
              <label htmlFor="review-comment" className="mb-2 block text-sm font-semibold text-gray-700">Comentário (opcional)</label>
              <textarea
                id="review-comment"
                value={comentario}
                onChange={(event) => setComentario(event.target.value)}
                maxLength={1000}
                rows={4}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
            </div>
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button
              type="button"
              disabled={estrelas === 0 || loading}
              onClick={submit}
              className="w-full rounded-2xl bg-[#0B3C74] py-4 text-sm font-bold text-white disabled:opacity-50"
            >
              {loading ? "A enviar..." : "Enviar avaliação"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
