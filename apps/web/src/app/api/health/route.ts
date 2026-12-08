import { connection } from "next/server";

import deployment from "@/lib/deployment.json";

export async function GET() {
  await connection();
  return Response.json({
    ok: true,
    network: deployment.network,
    contractId: deployment.contractId,
    dbConfigured: Boolean(process.env.DATABASE_URL),
    authConfigured: Boolean(process.env.DATABASE_URL && process.env.AUTH_SECRET),
    riskEngineConfigured: Boolean(process.env.RISK_ENGINE_URL),
  });
}
