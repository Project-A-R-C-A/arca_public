import { connection } from "next/server";

import { getChainState } from "@/lib/chain";
import { buildReport, paymentsCsv, selectExpenses } from "@/lib/reports";

/** Descarga de los pagos (90 % y retenciones liberadas) con los mismos filtros que la página de reportes. */
export async function GET(req: Request) {
  await connection();
  const url = new URL(req.url);
  const budget = Number(url.searchParams.get("budget")) || undefined;
  const q = url.searchParams.get("q") ?? undefined;
  const s = await getChainState();
  const csv = paymentsCsv(buildReport(s, selectExpenses(s, { budget, q })));
  const name = `aerarium-pagos${budget ? `-presupuesto-${budget}` : ""}.csv`;
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "no-store",
    },
  });
}
