# Simulador de pensión AFP

Aplicación web para proyectar el fondo y la pensión de un afiliado a la AFP (Perú). Curso Formulación, Evaluación y Gestión de Proyectos, UNMSM, 2026.

## Qué pide la tarea y dónde está

| Requisito | Dónde |
|---|---|
| Ingresos | Simulador, pestaña Carrera: ingreso de cada etapa |
| Edad de inicio de la proyección | Carrera: edad en que empieza la primera etapa |
| Incrementos de ingresos | Carrera: aumento de X % cada N años, y una etapa nueva por cada ascenso o cambio |
| Años de aporte y sin aportar | Aportes: años de aporte y lagunas |
| Tasa de interés, efectiva o nominal | Tasas: tasa de interés anual y tipo de tasa |
| Inflación | Tasas |
| Tasa real = interés − inflación | Tasas: resta simple por defecto, o Fisher; se muestra la diferencia |
| Escenarios básico, intermedio y optimista | Botón Plantillas; se comparan en Escenarios |
| Fondo, pensión mensual y anual | Indicadores del Simulador |
| Comparativa entre escenarios | Escenarios |
| Exportar reporte | Exportar (barra superior) o Reporte: PDF y Excel |

Además, dentro del Simulador y para cualquier caso: carrera por etapas (dependiente, independiente, empresario), análisis en frases, AFP frente a fondo indexado, riesgo (Monte Carlo), VAN y TIR, y combinaciones que más convienen.

## Usar

```bash
npm install
npm run dev        # http://localhost:3000
npx vitest run     # pruebas del modelo
npm run build
```

Todo se calcula en el navegador. Los datos quedan guardados solo en ese equipo.

## Estructura

```
src/modelo/      cálculo: parámetros, motor, finanzas, mortalidad, Monte Carlo, optimizador, fondo indexado y diagnóstico
src/reporte/     datos del reporte, PDF y Excel
src/components/  interfaz; presets.ts tiene las tres plantillas
src/app/         una carpeta por pantalla
../entrega/      capturas y reporte de ejemplo (scripts/capturas.mjs los regenera)
../docs/         fuentes de los datos legales
```
