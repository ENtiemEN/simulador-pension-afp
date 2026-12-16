// Controla Chrome sin ventana por su protocolo de depuración, sin dependencias. Lo usa capturas.mjs.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export async function abrirNavegador() {
  const perfil = mkdtempSync(join(tmpdir(), "afp-"));
  const p = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-prefers-reduced-motion", "--remote-debugging-port=0", `--user-data-dir=${perfil}`, "about:blank"]);
  const ws = await new Promise((ok, mal) => {
    let t = "";
    p.stderr.on("data", (d) => {
      t += d;
      const m = t.match(/ws:\/\/[^\s]+/);
      if (m) ok(m[0]);
    });
    p.on("exit", () => mal(new Error("Chrome no inició: " + t)));
  });
  const lista = await (await fetch(`http://${new URL(ws).host}/json`)).json();
  const s = new WebSocket(lista.find((x) => x.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => (s.onopen = r));
  let n = 0;
  const pend = new Map();
  const errores = [];
  s.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      pend.get(m.id)(m);
      pend.delete(m.id);
    } else if (m.method === "Runtime.exceptionThrown") errores.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    else if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errores.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
  };
  const cmd = (method, params = {}) =>
    new Promise((ok, mal) => {
      pend.set(++n, (m) => (m.error ? mal(new Error(m.error.message)) : ok(m.result)));
      s.send(JSON.stringify({ id: n, method, params }));
    });
  await cmd("Page.enable");
  await cmd("Runtime.enable");
  const js = async (expression) => {
    const r = await cmd("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return {
    cmd,
    js,
    errores,
    tamano: (width, height, escala = 1) => cmd("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: escala, mobile: width < 600 }),
    ir: async (url) => {
      await cmd("Page.navigate", { url });
      for (let i = 0; i < 60; i++) {
        await espera(150);
        if (await js("document.readyState==='complete' && !!document.querySelector('header')")) break;
      }
      await espera(700);
    },
    /** Pulsa el botón, pestaña o enlace cuyo texto o etiqueta coincide. */
    pulsar: async (texto) => {
      const t = JSON.stringify(texto);
      const ok = await js(
        `(()=>{const v=e=>e.offsetParent!==null;const b=[...document.querySelectorAll('button,a,[role=menuitem]')].filter(v).find(e=>e.innerText.trim()===${t}||e.getAttribute('aria-label')===${t});b?.click();return !!b})()`,
      );
      if (!ok) throw new Error("No encontré: " + texto);
      await espera(350);
    },
    /** Escribe en el campo con esa etiqueta, como un usuario, y sale de él. */
    escribir: async (etiqueta, valor) => {
      const e = JSON.stringify(etiqueta);
      const ok = await js(
        `(()=>{const i=[...document.querySelectorAll('input')].find(x=>x.offsetParent!==null&&(x.getAttribute('aria-label')===${e}||x.labels?.[0]?.innerText===${e}));i?.focus();i?.select();return !!i})()`,
      );
      if (!ok) throw new Error("No encontré el campo: " + etiqueta);
      await cmd("Input.insertText", { text: String(valor) });
      await js("document.activeElement.blur()");
      await espera(350);
    },
    captura: async (archivo) => writeFileSync(archivo, Buffer.from((await cmd("Page.captureScreenshot", { format: "png" })).data, "base64")),
    cerrar: async () => {
      await cmd("Browser.close").catch(() => {});
      p.kill();
    },
  };
}
