"use client";

import { useId, useState } from "react";
import { PROVINCIAS_ANGOLA } from "@/lib/provincias-angola";
import { MUNICIPIOS_POR_PROVINCIA, municipioPertenceAProvincia } from "@/lib/municipios-angola";

type Props = {
  provincia: string;
  municipio: string;
  onProvinciaChange: (value: string) => void;
  onMunicipioChange: (value: string) => void;
  destaque?: "azul" | "verde";
  dica?: string;
};

export function LocalizacaoAngolaSelect({ provincia, municipio, onProvinciaChange, onMunicipioChange, destaque = "azul", dica }: Props) {
  const [mostrarOrientacao, setMostrarOrientacao] = useState(false);
  const avisoId = useId();
  const opcoes = Object.hasOwn(MUNICIPIOS_POR_PROVINCIA, provincia)
    ? MUNICIPIOS_POR_PROVINCIA[provincia as keyof typeof MUNICIPIOS_POR_PROVINCIA]
    : [];
  const municipioAtualValido = municipioPertenceAProvincia(provincia, municipio);
  const classe = `w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-white focus:outline-none ${destaque === "verde" ? "focus:border-[#00A99D]" : "focus:border-[#0B3C74]"}`;

  return (
    <>
      <div>
        <label htmlFor={`${avisoId}-provincia`} className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Província *</label>
        <select id={`${avisoId}-provincia`} value={provincia} onChange={(event) => {
          onProvinciaChange(event.target.value);
          onMunicipioChange("");
          setMostrarOrientacao(false);
        }} className={classe} required>
          <option value="">Selecione a província</option>
          {PROVINCIAS_ANGOLA.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${avisoId}-municipio`} className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Município *</label>
        <select
          id={`${avisoId}-municipio`}
          value={municipioAtualValido ? municipio : ""}
          onFocus={() => { if (!provincia) setMostrarOrientacao(true); }}
          onClick={() => { if (!provincia) setMostrarOrientacao(true); }}
          onChange={(event) => {
            if (!provincia) { setMostrarOrientacao(true); return; }
            onMunicipioChange(event.target.value);
          }}
          aria-describedby={mostrarOrientacao && !provincia ? avisoId : undefined}
          className={classe}
          required
        >
          <option value="">{provincia ? "Selecione o município" : "Escolha primeiro a província"}</option>
          {opcoes.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        {mostrarOrientacao && !provincia && <p id={avisoId} role="status" className="mt-1 text-xs font-medium text-amber-700">Escolha primeiro a província; depois verá os municípios correspondentes.</p>}
        {provincia && municipio && !municipioAtualValido && <p className="mt-1 text-xs text-amber-700">Confirme o município nesta lista atualizada.</p>}
        {dica && <p className="mt-1 text-xs text-gray-400">{dica}</p>}
      </div>
    </>
  );
}
