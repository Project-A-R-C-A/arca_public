#!/usr/bin/env bash
# Despliega Arca en Stellar Testnet y carga los datos de la demo.
#
#   ./scripts/deploy-testnet.sh
#
# Hace lo siguiente:
#   1. crea y fondea con Friendbot las cuentas demo (identidades aer-* del CLI);
#   2. emite el activo CRC (colón de prueba) y despliega su contrato SAC;
#   3. despliega el contrato de Arca y le transfiere la tesorería;
#   4. registra actores, crea dos presupuestos (municipalidad y ONG), ejecuta
#      un historial de gastos y firma actas de recepción;
#   5. escribe deployments/testnet.json (público) y apps/web/.env.local
#      (secretos de Testnet, ignorado por git).
#
# Todas las instituciones y proveedores son ficticios.
set -euo pipefail

cd "$(dirname "$0")/.."
NET=testnet
WASM=target/wasm32v1-none/release/aerarium.wasm
DECIMALS=10000000 # 7 decimales del SAC
FY_END=1798783199  # 31 dic 2026 23:59:59 hora de Costa Rica

log() { printf '\n\033[1;36m▸ %s\033[0m\n' "$*"; }
crc() { echo "$(( $1 * DECIMALS ))"; } # colones → unidades del token

ensure_key() {
  if ! stellar keys address "$1" >/dev/null 2>&1; then
    stellar keys generate "$1" --network "$NET" --fund >/dev/null
  else
    # Si la cuenta no existe en la red (Testnet se reinicia), fondearla de nuevo.
    stellar keys fund "$1" --network "$NET" >/dev/null 2>&1 || true
  fi
  stellar keys address "$1"
}

invoke() { # invoke <source> <fn> args...
  local src=$1; shift
  stellar contract invoke --id "$CONTRACT" --source "$src" --network "$NET" --send=yes -- "$@"
}

sha() { printf '%s' "$1" | shasum -a 256 | cut -d' ' -f1; }

rpc_latest() {
  curl -s -X POST -H 'Content-Type: application/json' \
    -d '{"jsonrpc":"2.0","id":1,"method":"getLatestLedger"}' https://soroban-testnet.stellar.org |
    python3 -c 'import sys,json; print(json.load(sys.stdin)["result"]["sequence"])'
}

log "Compilando contrato"
stellar contract build >/dev/null
test -f "$WASM"

log "Cuentas demo"
ADMIN=$(ensure_key aer-contraloria)
ISSUER=$(ensure_key aer-emisor)
HACIENDA=$(ensure_key aer-autoridad)
COOP=$(ensure_key aer-cooperacion)
MUNI=$(ensure_key aer-muni)
ONG=$(ensure_key aer-ong)
SUP_A=$(ensure_key aer-prov-orosi)
SUP_B=$(ensure_key aer-prov-asfaltos)
SUP_C=$(ensure_key aer-prov-brisa)
SUP_D=$(ensure_key aer-prov-solar)
echo "admin=$ADMIN"

log "Activo CRC (colón de prueba) y su contrato SAC"
stellar contract asset deploy --asset "CRC:$ISSUER" --source aer-emisor --network "$NET" >/dev/null 2>&1 || true
TOKEN=$(stellar contract id asset --asset "CRC:$ISSUER" --network "$NET")
echo "token=$TOKEN"

log "Trustlines de proveedores hacia CRC"
for k in aer-prov-orosi aer-prov-asfaltos aer-prov-brisa aer-prov-solar; do
  stellar tx new change-trust --source "$k" --line "CRC:$ISSUER" --network "$NET" >/dev/null 2>&1 || true
done

log "Desplegando el contrato de Arca"
START_LEDGER=$(rpc_latest)
CONTRACT=$(stellar contract deploy --wasm "$WASM" --source aer-contraloria --network "$NET" \
  --alias aerarium -- --admin "$ADMIN" --payment_token "$TOKEN")
echo "contract=$CONTRACT"

log "Tesorería: ₡140M al contrato"
stellar contract invoke --id "$TOKEN" --source aer-emisor --network "$NET" --send=yes -- \
  mint --to "$CONTRACT" --amount "$(crc 140000000)" >/dev/null

log "Registro de actores"
reg() { invoke aer-contraloria register_actor --actor "$1" --role "$2" --name "$3" --legal_id "$4" >/dev/null; echo "  $2 · $3"; }
reg "$HACIENDA" Authority "Autoridad Presupuestaria Nacional (demo)" "2-100-000001"
reg "$COOP"     Authority "Fondo de Cooperación Verde (demo)" "4-000-000002"
reg "$MUNI"     Institution "Municipalidad de Santa Aurora" "3-014-000003"
reg "$ONG"      Institution "Fundación Raíces Verdes" "3-006-000004"
reg "$SUP_A"    Supplier "Constructora Orosí S.A." "3-101-000005"
reg "$SUP_B"    Supplier "Asfaltos del Valle S.A." "3-101-000006"
reg "$SUP_C"    Supplier "Consultores Brisa Ltda." "3-102-000007"
reg "$SUP_D"    Supplier "Solar Comunitaria S.R.L." "3-102-000008"

log "Presupuestos"
B1=$(stellar contract invoke --id "$CONTRACT" --source aer-autoridad --network "$NET" --send=yes -- \
  create_budget --authority "$HACIENDA" --institution "$MUNI" --name "Infraestructura vial 2026" \
  --fiscal_year 2026 --total "$(crc 100000000)" --expires_at "$FY_END" \
  --lines "[[\"5.02.02 Vías de comunicación\",\"$(crc 80000000)\"],[\"1.08.05 Mantenimiento de vías\",\"$(crc 20000000)\"]]" | tr -d '"')
invoke aer-contraloria approve_budget --budget_id "$B1" >/dev/null
echo "  #$B1 Infraestructura vial 2026 · ₡100M"

B2=$(stellar contract invoke --id "$CONTRACT" --source aer-cooperacion --network "$NET" --send=yes -- \
  create_budget --authority "$COOP" --institution "$ONG" --name "Energía solar comunitaria (cooperación)" \
  --fiscal_year 2026 --total "$(crc 40000000)" --expires_at "$FY_END" \
  --lines "[[\"5.01.99 Equipo y paneles\",\"$(crc 30000000)\"],[\"1.04.99 Servicios técnicos\",\"$(crc 10000000)\"]]" | tr -d '"')
invoke aer-contraloria approve_budget --budget_id "$B2" >/dev/null
echo "  #$B2 Energía solar comunitaria · ₡40M"

log "Historial de gastos"
expense() { # expense <inst-key> <inst> <budget> <line> <supplier> <colones> <desc> <score> <approve> <note> <execute>
  local id
  id=$(stellar contract invoke --id "$CONTRACT" --source "$1" --network "$NET" --send=yes -- \
    request_expense --institution "$2" --budget_id "$3" --line_code "$4" --supplier "$5" \
    --amount "$(crc "$6")" --invoice_hash "$(sha "factura|$3|$7|$6")" --description "$7" | tr -d '"')
  if [ "$8" != "-" ]; then
    local note=${10}
    [ -z "$note" ] && note='""' # el CLI no acepta un argumento vacío; va como string JSON
    invoke aer-contraloria review_expense --expense_id "$id" --approve "$9" --risk_score "$8" --note "$note" >/dev/null
    if [ "${11}" = "yes" ]; then
      invoke "$1" execute_expense --institution "$2" --expense_id "$id" >/dev/null
    fi
  fi
  echo "  gasto #$id · ₡$6 · $7"
}
VIAS="5.02.02 Vías de comunicación"
MANT="1.08.05 Mantenimiento de vías"
expense aer-muni "$MUNI" "$B1" "$VIAS" "$SUP_A" 25000000 "Recarpeteo ruta cantonal 1-01-045" 12 true "" yes
expense aer-muni "$MUNI" "$B1" "$MANT" "$SUP_B" 4500000 "Bacheo calle La Esperanza" 8 true "" yes
expense aer-muni "$MUNI" "$B1" "$VIAS" "$SUP_A" 18000000 "Cunetas y aceras barrio El Carmen" 41 true "Precio dentro del rango; proveedor con alta participación" yes
expense aer-muni "$MUNI" "$B1" "$MANT" "$SUP_B" 15000000 "Bacheo calle La Esperanza (ampliación)" 94 false "Sobreprecio de +233 % frente a contrataciones comparables; posible fraccionamiento" no
expense aer-ong  "$ONG"  "$B2" "5.01.99 Equipo y paneles" "$SUP_D" 12000000 "Paneles solares escuela Los Ángeles" 15 true "" yes
expense aer-ong  "$ONG"  "$B2" "1.04.99 Servicios técnicos" "$SUP_C" 2800000 "Estudio de carga eléctrica" 22 true "" yes
expense aer-muni "$MUNI" "$B1" "$VIAS" "$SUP_C" 3900000 "Diseño de puente peatonal Quebrada Honda" - - - -

log "Actas de recepción (liberan la retención del 10 %)"
acta() { # acta <inst-key> <inst> <expense-id> <texto>
  invoke "$1" confirm_delivery --institution "$2" --expense_id "$3" --delivery_hash "$(sha "acta|$3|$4")" >/dev/null
  echo "  acta del gasto #$3 · $4"
}
acta aer-muni "$MUNI" 1 "Recepción definitiva recarpeteo ruta 1-01-045"
acta aer-muni "$MUNI" 2 "Recepción bacheo calle La Esperanza"
acta aer-ong  "$ONG"  5 "Paneles instalados y en operación"

log "Escribiendo configuración"
mkdir -p deployments
cat > deployments/testnet.json <<JSON
{
  "network": "testnet",
  "rpcUrl": "https://soroban-testnet.stellar.org",
  "networkPassphrase": "Test SDF Network ; September 2015",
  "contractId": "$CONTRACT",
  "startLedger": $START_LEDGER,
  "token": { "code": "CRC", "issuer": "$ISSUER", "contractId": "$TOKEN", "decimals": 7 },
  "actors": {
    "contraloria": "$ADMIN",
    "autoridad": "$HACIENDA",
    "cooperacion": "$COOP",
    "muni": "$MUNI",
    "ong": "$ONG",
    "proveedores": ["$SUP_A", "$SUP_B", "$SUP_C", "$SUP_D"]
  },
  "deployedAt": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
JSON

cp deployments/testnet.json apps/web/src/lib/deployment.json

# Conserva DATABASE_URL si ya existía (la base es opcional).
DB_LINE=$(grep -h '^DATABASE_URL=' apps/web/.env.local 2>/dev/null || true)
cat > apps/web/.env.local <<ENV
# Generado por scripts/deploy-testnet.sh. Llaves SOLO de Testnet, nunca de mainnet.
AERARIUM_CONTRACT_ID=$CONTRACT
CONTRALORIA_SECRET=$(stellar keys show aer-contraloria)
MUNI_SECRET=$(stellar keys show aer-muni)
ONG_SECRET=$(stellar keys show aer-ong)
AUTORIDAD_SECRET=$(stellar keys show aer-autoridad)
COOPERACION_SECRET=$(stellar keys show aer-cooperacion)
EMISOR_SECRET=$(stellar keys show aer-emisor)
RISK_ENGINE_URL=
$DB_LINE
ENV

log "Listo · https://stellar.expert/explorer/testnet/contract/$CONTRACT"
