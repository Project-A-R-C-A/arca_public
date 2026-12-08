// Sincroniza los eventos del contrato con Postgres. Pensado para un cron
// (Vercel Schedules) cada pocas horas, para no perder eventos aunque nadie
// abra la web en una semana. Si CRON_SECRET existe, exige
// `Authorization: Bearer <CRON_SECRET>`.
import { revalidateTag } from "next/cache";
import { connection } from "next/server";

import { getDb } from "@/lib/db";
import { syncEvents } from "@/lib/indexer";

export async function GET(request: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "No autorizado" }, { status: 401 });
  }
  if (!getDb()) {
    return Response.json({ ok: false, error: "Sin DATABASE_URL: el indexador está apagado" }, { status: 503 });
  }
  try {
    const result = await syncEvents();
    if (result.inserted > 0) revalidateTag("chain", "max");
    return Response.json({ ok: true, ...result });
  } catch (err) {
    console.error(err);
    return Response.json({ ok: false, error: err instanceof Error ? err.message : "Error" }, { status: 500 });
  }
}
