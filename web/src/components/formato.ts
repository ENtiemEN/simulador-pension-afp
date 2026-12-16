/** Con espacio duro, para que una cifra no se parta en dos líneas. Un solo formato de cifras para pantalla, PDF y Excel. */
export const soles = (x: number) => "S/\u00a0" + Math.round(x).toLocaleString("es-PE");
export const miles = (x: number) =>
  Math.abs(x) >= 1e6 ? `S/\u00a0${(x / 1e6).toLocaleString("es-PE", { maximumFractionDigits: 2 })}\u00a0M` : Math.abs(x) >= 10000 ? `S/\u00a0${Math.round(x / 1000).toLocaleString("es-PE")}\u00a0mil` : soles(x);
export const pct = (x: number, dec = 1) => `${(x * 100).toLocaleString("es-PE", { minimumFractionDigits: dec, maximumFractionDigits: dec })}\u00a0%`;
export const anios = (n: number) => `${n} ${n === 1 ? "año" : "años"}`;
