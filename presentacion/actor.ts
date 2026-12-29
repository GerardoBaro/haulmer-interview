import type { NombreMarco } from "./pasos.ts";

/** Qué hace el cursor sobre las pantallas reales. */
export type Accion =
  | [NombreMarco, "clic", sel: string, texto?: string]
  | [NombreMarco, "espera", ms: number]
  | [NombreMarco, "aparece", sel: string, texto?: string]
  | [NombreMarco, "ver", sel: string, texto?: string, modo?: "instantaneo"]
  | [NombreMarco, "camara", sel: string, zoom: number, texto?: string]
  | [NombreMarco, "cambio", sel: string];
export type Marca = { marco: NombreMarco; sel: string; texto?: string; tono?: "rojo"; ajustar?: boolean };
export type Camara = { rect: DOMRect; zoom: number };

export const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const FLECHA = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 2.5 19.5 14l-6.6.9L9.4 21z" fill="#16224a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>',
);
const ESTILO = `
html { scrollbar-width: none; }
html::-webkit-scrollbar { display: none; }
/* El control Demo es para probar a mano; aquí la presentación cambia de persona. */
.fixed.bottom-3.left-3 { display: none; }
html[data-sin-avisos] [data-slot="toast-viewport"] { visibility: hidden; }
/* El anillo de foco es para quien navega con Tab, no para los clics del cursor. */
html:not([data-tab]) :focus-visible { outline: none !important; --tw-ring-shadow: 0 0 #0000 !important; }
.p-cursor { width: 30px; height: 30px; background: url("data:image/svg+xml,${FLECHA}"); position: fixed; left: 0; top: 0; z-index: 9999; pointer-events: none; opacity: 0; translate: 60vw 70vh; transition: translate .7s cubic-bezier(.5,0,.15,1), opacity .25s; filter: drop-shadow(0 2px 3px rgb(0 0 0 / .3)); }
.p-cursor.activo { opacity: 1; }
.p-cursor i { position: absolute; left: -13px; top: -15px; width: 36px; height: 36px; border-radius: 50%; border: 3px solid #16224a; opacity: 0; }
.p-cursor.clic i { animation: p-clic .45s ease-out; }
@keyframes p-clic { from { opacity: .8; scale: .2; } to { opacity: 0; scale: 1.5; } }
.p-marca { position: fixed; z-index: 9000; box-sizing: border-box; pointer-events: none; border: 3px solid #1f45d8; background: rgb(31 69 216 / .08); animation: p-entra .45s ease both; }
.p-marca[data-tono="rojo"] { border-color: #b3202e; background: rgb(179 32 46 / .08); }
@keyframes p-entra { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .p-cursor, .p-cursor i, .p-marca { transition-duration: .01ms; animation-duration: .01ms; } }
`;

/** Una pantalla del prototipo dentro de un iframe del mismo origen. */
export class Marco {
  private cursor!: HTMLElement;
  private marcas: HTMLElement[] = [];
  private cuadro = 0;
  private salto = 0;

  constructor(
    private iframe: HTMLIFrameElement,
    alTeclear: (e: KeyboardEvent) => boolean,
  ) {
    const estilo = this.doc.createElement("style");
    estilo.textContent = ESTILO;
    this.doc.head.appendChild(estilo);
    this.cursor = this.doc.createElement("div");
    this.cursor.className = "p-cursor";
    this.cursor.appendChild(this.doc.createElement("i"));
    this.doc.body.appendChild(this.cursor);
    this.avisos(false);
    // Las flechas mueven la presentación aunque el foco esté aquí, salvo si alguien está escribiendo.
    let escribiendo = false;
    this.doc.addEventListener("pointerdown", (e) => {
      delete this.doc.documentElement.dataset.tab;
      if (e.isTrusted) escribiendo = !!(e.target as Element).closest("input, select");
    }, true);
    this.doc.addEventListener("keydown", (e) => {
      if (e.key === "Tab") this.doc.documentElement.dataset.tab = "";
      if (e.isTrusted && !escribiendo && alTeclear(e)) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  private get win() {
    return this.iframe.contentWindow!;
  }
  private get doc() {
    return this.iframe.contentDocument!;
  }

  buscar(sel: string, texto?: string): HTMLElement | undefined {
    return [...this.doc.querySelectorAll<HTMLElement>(sel)].find((e) => {
      const { width, height } = e.getBoundingClientRect();
      return width > 0 && height > 0 && (!texto || e.textContent.includes(texto));
    });
  }

  async hasta(sel: string, texto: string | undefined, vigente: () => boolean, ms = 6000): Promise<HTMLElement | undefined> {
    for (let t = 0; t < ms && vigente(); t += 40) {
      const e = this.buscar(sel, texto);
      if (e) return e;
      await espera(40);
    }
    return undefined;
  }

  /** Muestra u oculta los avisos. Al mostrarlos, cierra los que quedaron de antes. */
  avisos(ver: boolean) {
    if (ver) for (const b of this.doc.querySelectorAll<HTMLElement>('[data-slot="toast-close"]')) b.click();
    this.doc.documentElement.toggleAttribute("data-sin-avisos", !ver);
  }

  get ruta() {
    return this.win.location.pathname;
  }

  private navegar(ruta: string) {
    this.win.history.pushState({ idx: ++this.salto }, "", ruta);
    this.win.dispatchEvent(new PopStateEvent("popstate", { state: this.win.history.state }));
  }

  /** Abre una ruta sin recargar. Con `releer`, sale y vuelve a entrar para no mostrar datos viejos. */
  async abrir(ruta: string, releer: boolean) {
    if (this.ruta === ruta && !releer) return;
    if (this.ruta === ruta) {
      this.navegar("/carta");
      await espera(40);
    }
    this.navegar(ruta);
    this.win.scrollTo(0, 0);
  }

  limpiar() {
    this.cursor.classList.remove("activo");
    this.win.cancelAnimationFrame(this.cuadro);
    for (const m of this.marcas) m.remove();
    this.marcas = [];
  }

  /** Contornos que siguen a un elemento: esquina recta si es recto y concéntrica si es redondeado. */
  marcar(marcas: Marca[]) {
    this.limpiar();
    this.marcas = marcas.map((m, i) => {
      const e = this.doc.createElement("div");
      e.className = "p-marca";
      e.dataset.tono = m.tono ?? "";
      e.style.animationDelay = `${i * 200}ms`;
      this.doc.body.appendChild(e);
      return e;
    });
    const seguir = () => {
      marcas.forEach((m, i) => {
        const caja = this.marcas[i]!;
        const e = this.buscar(m.sel, m.texto);
        caja.style.visibility = e ? "visible" : "hidden";
        if (!e) return;
        let r = e.getBoundingClientRect();
        if (m.ajustar) {
          const rango = this.doc.createRange();
          rango.selectNodeContents(e);
          r = rango.getBoundingClientRect();
        }
        const fuera = e.tagName === "TD" ? -1 : 6;
        const radio = m.ajustar ? 0 : Number.parseFloat(this.win.getComputedStyle(e).borderTopLeftRadius) || 0;
        Object.assign(caja.style, {
          left: `${r.left - fuera}px`,
          top: `${r.top - fuera}px`,
          width: `${r.width + fuera * 2}px`,
          height: `${r.height + fuera * 2}px`,
          borderRadius: radio ? `${radio + fuera}px` : "0",
        });
      });
      this.cuadro = this.win.requestAnimationFrame(seguir);
    };
    if (marcas.length) seguir();
  }

  /** Ejecuta una acción. Devuelve false si se canceló o no encontró su elemento. */
  async actuar(a: Accion, vigente: () => boolean, alEnfocar: (c: Camara) => void): Promise<boolean> {
    if (a[1] === "espera") {
      await espera(a[2]);
      return vigente();
    }
    if (a[1] === "cambio") {
      const antes = this.buscar(a[2])?.textContent;
      for (let t = 0; t < 4000 && vigente() && this.buscar(a[2])?.textContent === antes; t += 40) await espera(40);
      return vigente();
    }
    const e = await this.hasta(a[2], a[1] === "camara" ? a[4] : a[3], vigente);
    if (!e || !vigente()) return false;
    if (a[1] === "camara") {
      alEnfocar({ rect: e.getBoundingClientRect(), zoom: a[3] });
      await espera(900);
    }
    if (a[1] === "ver") {
      const suave = a[4] !== "instantaneo";
      e.scrollIntoView({ block: "center", behavior: suave ? "smooth" : "instant" });
      if (suave) await espera(700);
    }
    if (a[1] === "clic") {
      const r = e.getBoundingClientRect();
      this.cursor.classList.add("activo");
      this.cursor.style.translate = `${r.left + Math.min(r.width * 0.6, r.width - 8)}px ${r.top + r.height * 0.6}px`;
      await espera(780);
      if (!vigente()) return false;
      this.cursor.classList.remove("clic");
      void this.cursor.offsetWidth;
      this.cursor.classList.add("clic");
      await espera(160);
      if (!vigente()) return false;
      e.click();
      await espera(320);
    }
    return vigente();
  }
}
