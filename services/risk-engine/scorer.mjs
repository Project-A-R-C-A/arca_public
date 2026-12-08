export const HIGH = 70;
export const MEDIUM = 40;

const DAY_MS = 86_400_000;

const REFERENCE = {
  "5.02.02": 21_000_000,
  "1.08.05": 4_600_000,
  "5.01.99": 11_000_000,
  "1.04.99": 3_000_000,
};

function lineKey(code) {
  return String(code).trim().split(" ")[0];
}

function crcShort(v) {
  if (Math.abs(v) >= 1_000_000) {
    return `₡${(v / 1_000_000).toLocaleString("es-CR", { maximumFractionDigits: 1 })}M`;
  }
  return `₡${Math.round(v).toLocaleString("es-CR")}`;
}

function similarity(a, b) {
  const grams = (s) => {
    const t = String(s).toLowerCase().replace(/\s+/g, " ");
    const m = new Map();
    for (let i = 0; i < t.length - 1; i++) {
      const g = t.slice(i, i + 2);
      m.set(g, (m.get(g) ?? 0) + 1);
    }
    return m;
  };
  const ga = grams(a);
  const gb = grams(b);
  let inter = 0;
  for (const [g, n] of ga) inter += Math.min(n, gb.get(g) ?? 0);
  const total =
    [...ga.values()].reduce((x, y) => x + y, 0) +
    [...gb.values()].reduce((x, y) => x + y, 0);
  return total ? (2 * inter) / total : 0;
}

export function validateScoreRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Request body must be a JSON object.";
  }
  if (typeof body.supplier !== "string" || !body.supplier.trim()) {
    return "Field 'supplier' must be a non-empty string.";
  }
  if (typeof body.line_code !== "string" || !body.line_code.trim()) {
    return "Field 'line_code' must be a non-empty string.";
  }
  if (typeof body.amount !== "number" || !Number.isFinite(body.amount) || body.amount <= 0) {
    return "Field 'amount' must be a positive finite number.";
  }
  if (typeof body.description !== "string") {
    return "Field 'description' must be a string.";
  }
  if (body.requested_at !== undefined && Number.isNaN(Date.parse(String(body.requested_at)))) {
    return "Field 'requested_at' must be a valid ISO timestamp.";
  }
  if (body.context !== undefined && !Array.isArray(body.context)) {
    return "Field 'context' must be an array.";
  }
  return null;
}

export function scoreRequest(body) {
  const supplier = body.supplier.trim();
  const supplierName =
    typeof body.supplier_name === "string" && body.supplier_name.trim()
      ? body.supplier_name.trim()
      : supplier;
  const lineCode = body.line_code.trim();
  const amount = body.amount;
  const description = body.description;
  const requestedAt = body.requested_at ? Date.parse(String(body.requested_at)) : Date.now();
  const others = (body.context ?? []).filter((e) => e && e.status !== "Rejected");

  const signals = [];

  const ref = REFERENCE[lineKey(lineCode)];
  if (ref && amount > ref * 1.4) {
    const p = (amount / ref - 1) * 100;
    signals.push({
      type: "sobreprecio",
      detail: `${crcShort(amount)} frente a una referencia de ${crcShort(ref)} (+${p.toFixed(0)} %) en la partida ${lineKey(lineCode)}`,
      weight: Math.min(60, Math.round(15 + p / 6)),
    });
  }

  const related = others.filter((e) => {
    const ts = e.requested_at ? Date.parse(String(e.requested_at)) : requestedAt;
    return (
      e.supplier === supplier &&
      lineKey(e.line_code) === lineKey(lineCode) &&
      Math.abs(requestedAt - ts) <= 60 * DAY_MS
    );
  });
  const relatedTotal = related.reduce((s, e) => s + Number(e.amount || 0), 0) + amount;
  if (related.length && relatedTotal >= 15_000_000) {
    signals.push({
      type: "fraccionamiento",
      detail: `${related.length + 1} compras al mismo proveedor en la misma partida en 60 días suman ${crcShort(relatedTotal)}`,
      weight: 20,
    });
  }

  if (others.length >= 2) {
    const total = others.reduce((s, e) => s + Number(e.amount || 0), 0) + amount;
    const supSum =
      others
        .filter((e) => e.supplier === supplier)
        .reduce((s, e) => s + Number(e.amount || 0), 0) + amount;
    const share = total > 0 ? supSum / total : 0;
    if (share >= 0.35) {
      signals.push({
        type: "concentracion_proveedor",
        detail: `El proveedor concentraría el ${(share * 100).toFixed(0)} % del gasto de la institución`,
        weight: Math.min(25, Math.round(share * 30)),
      });
    }
  }

  const twin = others.find(
    (e) => e.supplier === supplier && similarity(e.description ?? "", description) >= 0.75,
  );
  if (twin) {
    signals.push({
      type: "objeto_similar",
      detail: `Descripción casi igual a un gasto previo: «${twin.description}»`,
      weight: 15,
    });
  }

  if (others.length && others.every((e) => e.supplier !== supplier)) {
    signals.push({
      type: "proveedor_nuevo",
      detail: "Primera contratación de este proveedor con la institución",
      weight: 8,
    });
  }

  const score = Math.min(100, 5 + signals.reduce((s, x) => s + x.weight, 0));
  const level = score >= HIGH ? "alto" : score >= MEDIUM ? "medio" : "bajo";
  const main = [...signals].sort((a, b) => b.weight - a.weight)[0];
  const explanation = main
    ? [
        main.detail,
        ...signals
          .filter((s) => s !== main)
          .map((s) => s.detail.charAt(0).toLowerCase() + s.detail.slice(1)),
      ].join("; ") + "."
    : `La solicitud de ${crcShort(amount)} para ${supplierName} está dentro de los rangos de referencia y no presenta patrones atípicos.`;
  const recommended_action =
    level === "alto"
      ? "Revisión manual antes de aprobar. Una alerta no es evidencia de irregularidad."
      : level === "medio"
        ? "Verificar la documentación de respaldo antes de aprobar."
        : "Aprobar con el flujo normal.";

  return { score, level, signals, explanation, recommended_action };
}
