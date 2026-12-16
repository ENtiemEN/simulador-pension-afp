import type { TipoTrabajo } from "../modelo/parametros";

export const NOMBRE_TIPO: Record<TipoTrabajo, string> = { dependiente: "Dependiente", independiente: "Independiente", empresario: "Empresario" };
/** El mismo color en la lista de etapas, la línea de vida y el gráfico de ingresos. */
export const COLOR_TIPO: Record<TipoTrabajo, string> = { dependiente: "var(--series-1)", independiente: "var(--series-2)", empresario: "var(--series-3)" };
