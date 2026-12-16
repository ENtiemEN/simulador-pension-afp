# Simulador de pensión AFP

Aplicación web para proyectar el fondo y la pensión de un afiliado a la AFP (Perú). Curso Formulación, Evaluación y Gestión de Proyectos, UNMSM, 2026.

## Qué pide la tarea y dónde está

| Requisito | Dónde |
|---|---|
| Ingresos | Simulador, pestaña Trabajo: ingreso mensual inicial |
| Edad de inicio de la proyección | Trabajo: edad de inicio |
| Incrementos de ingresos | Trabajo: aumento de X % cada N años, y ascensos por edad |
| Años de aporte y sin aportar | Aportes: años de aporte y lagunas |
| Tasa de interés, efectiva o nominal | Tasas: tasa de interés anual y tipo de tasa |
| Inflación | Tasas |
| Tasa real = interés − inflación | Tasas: resta simple por defecto, o Fisher; se muestra la diferencia |
| Escenarios básico, intermedio y optimista | Barra superior, en todas las pantallas |
| Fondo, pensión mensual y anual | Indicadores del Simulador |
| Comparativa entre escenarios | Escenarios |
| Exportar reporte | Exportar (barra superior) o Reporte: PDF y Excel |

Además: riesgo (Monte Carlo), VAN y TIR, y combinaciones que más convienen, en Análisis.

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
src/modelo/      cálculo: parámetros, motor, finanzas, mortalidad, Monte Carlo, optimizador
src/reporte/     datos del reporte, PDF y Excel
src/components/  interfaz; presets.ts tiene los tres escenarios
src/app/         una carpeta por pantalla
../entrega/      capturas y reporte de ejemplo (scripts/capturas.mjs los regenera)
../docs/         fuentes de los datos legales
```
