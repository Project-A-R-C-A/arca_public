// Display-only English for names and descriptions that were written to the contract in Spanish.
// The chain keeps the originals (the demo logic compares them), so we translate only when rendering.
const MAP: Record<string, string> = {
  // budgets
  "Infraestructura vial 2026": "Road infrastructure 2026",
  "Energía solar comunitaria (cooperación)": "Community solar energy (cooperation)",
  // budget lines
  "5.02.02 Vías de comunicación": "5.02.02 Roads",
  "1.08.05 Mantenimiento de vías": "1.08.05 Road maintenance",
  "5.01.99 Equipo y paneles": "5.01.99 Equipment and panels",
  "1.04.99 Servicios técnicos": "1.04.99 Technical services",
  "2.99.99 Gastos de representación": "2.99.99 Entertainment expenses",
  // actors
  "Autoridad Presupuestaria Nacional (demo)": "National Budget Authority (demo)",
  "Fondo de Cooperación Verde (demo)": "Green Cooperation Fund (demo)",
  "Municipalidad de Santa Aurora": "Municipality of Santa Aurora",
  "Fundación Raíces Verdes": "Green Roots Foundation",
  "Constructora Orosí S.A.": "Orosí Construction Co.",
  "Asfaltos del Valle S.A.": "Valley Asphalt Co.",
  "Consultores Brisa Ltda.": "Brisa Consulting Ltd.",
  "Solar Comunitaria S.R.L.": "Community Solar LLC",
  // payment descriptions
  "Señalización vial ruta 1-01-045": "Road signage, route 1-01-045",
  "Demarcación de pasos peatonales frente a la escuela": "Pedestrian crossing markings in front of the school",
  "Reparación de alcantarilla en calle Los Pinos": "Culvert repair on Los Pinos street",
  "Bacheo de emergencia en ruta cantonal 1-01-012": "Emergency pothole repair, county road 1-01-012",
  "Barandas de seguridad en el puente del río Seco": "Safety railings on the Río Seco bridge",
  "Recarpeteo ruta cantonal 1-01-045": "Resurfacing of county road 1-01-045",
  "Bacheo calle La Esperanza": "Pothole repair, La Esperanza street",
  "Cunetas y aceras barrio El Carmen": "Gutters and sidewalks, El Carmen",
  "Bacheo calle La Esperanza (ampliación)": "Pothole repair, La Esperanza street (extension)",
  "Paneles solares escuela Los Ángeles": "Solar panels, Los Ángeles school",
  "Estudio de carga eléctrica": "Electrical load study",
  "Diseño de puente peatonal Quebrada Honda": "Pedestrian bridge design, Quebrada Honda",
  "Pago a una cuenta que nadie autorizó": "Payment to an account nobody authorized",
  "Monto mayor al saldo de la partida": "Amount above the line's balance",
  "Gasto en una partida que el presupuesto no tiene": "Spending on a line the budget doesn't have",
  "Cobrar otra vez una factura ya pagada": "Charging an invoice that was already paid",
};

export function en(s: string | undefined | null): string {
  if (!s) return "";
  const tramo = s.match(/^(.*) · tramo (\d+)$/);
  if (tramo) return `${en(tramo[1])} · section ${tramo[2]}`;
  return MAP[s] ?? s;
}
