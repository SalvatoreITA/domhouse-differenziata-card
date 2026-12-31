/**
 * DomHouse Differenziata Card
 * Card Lovelace per "Centro Controllo Raccolta Differenziata" (DomHouse.it)
 * Si auto-configura dal calendario: basta `calendario: <slug>` (es. casa).
 *
 * Salvatore Lentini · DomHouse.it
 */

const CARD_VERSION = "1.3.1";
const PREFIX = "differenziata";

const GIORNI_BREVI = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

const MODES = {
  sera_prima: "Sera prima",
  mattina_stessa: "Giorno stesso",
};

/** Bidone carrellato SVG colorato (coperchio, maniglia, ruota) + icona opzionale */
function binSvg(color, width, icon) {
  const h = Math.round(width * 1.3);
  const c = color || "#7F8C8D";
  const size = Math.round(width * 0.3);
  const ic = icon
    ? `<ha-icon class="bi" icon="${icon}" style="color:${c};--mdc-icon-size:${size}px;width:${size}px;height:${size}px;top:${Math.round((h * 30) / 52 - size / 2)}px;left:${Math.round(width / 2 - size / 2)}px"></ha-icon>`
    : "";
  return `<span class="bin" style="width:${width}px;height:${h}px">
    <svg width="${width}" height="${h}" viewBox="0 0 40 52">
      <rect x="27" y="1" width="9" height="5" rx="1.5" fill="${c}"/>
      <rect x="2" y="5" width="36" height="7" rx="2" fill="${c}"/>
      <rect x="2" y="10" width="36" height="2" fill="rgba(0,0,0,.25)"/>
      <path d="M5 13H35L32 45H8Z" fill="${c}"/>
      <path d="M5 13H35L34.6 18H5.4Z" fill="rgba(0,0,0,.15)"/>
      <rect x="11" y="22" width="2.5" height="18" rx="1.2" fill="rgba(255,255,255,.28)"/>
      <rect x="26.5" y="22" width="2.5" height="18" rx="1.2" fill="rgba(255,255,255,.28)"/>
      ${icon ? `<circle cx="20" cy="30" r="7.5" fill="rgba(255,255,255,.92)"/>` : ""}
      <circle cx="11" cy="47" r="4" fill="#444441"/><circle cx="11" cy="47" r="1.5" fill="#B4B2A9"/>
    </svg>${ic}</span>`;
}

function findCalendars(hass) {
  if (!hass) return [];
  const re = new RegExp(`^sensor\\.${PREFIX}_(.+)_prossimo_ritiro$`);
  return Object.keys(hass.states)
    .map((id) => id.match(re))
    .filter(Boolean)
    .map((m) => m[1]);
}

function parseDate(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function relDays(n) {
  if (n === 0) return "Oggi";
  if (n === 1) return "Domani";
  if (n === 2) return "Dopodomani";
  return `Tra ${n} giorni`;
}

class DomHouseDifferenziataCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._settingsOpen = false;
    this._sig = "";
  }

  static getConfigElement() {
    return document.createElement("domhouse-differenziata-card-editor");
  }

  static getStubConfig(hass) {
    const cals = findCalendars(hass);
    return { calendario: cals[0] || "casa" };
  }

  setConfig(config) {
    if (!config || !config.calendario) {
      throw new Error("Imposta 'calendario' (es. casa)");
    }
    this._config = { mostra_impostazioni: true, ...config };
    this._sig = "";
    if (this._hass) this._render();
  }

  getCardSize() {
    return 4;
  }

  _id(platform, key) {
    return `${platform}.${PREFIX}_${this._config.calendario}_${key}`;
  }

  _ids() {
    return {
      next: this._id("sensor", "prossimo_ritiro"),
      done: this._id("switch", "portati_fuori"),
      push: this._id("switch", "notifica_push"),
      alexa: this._id("switch", "notifica_alexa"),
      google: this._id("switch", "notifica_google"),
      mode: this._id("select", "modalita_promemoria"),
      time: this._id("time", "orario_notifica"),
    };
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    const sig = Object.values(this._ids())
      .map((id) => hass.states[id]?.last_updated + (hass.states[id]?.state ?? ""))
      .join("|");
    if (sig !== this._sig) {
      this._sig = sig;
      this._render();
    }
  }

  _call(domain, service, data) {
    this._hass.callService(domain, service, data);
  }

  _more(entityId) {
    const ev = new Event("hass-more-info", { bubbles: true, composed: true });
    ev.detail = { entityId };
    this.dispatchEvent(ev);
  }

  /** Bidoni: grandi con icona (hero), piccoli affiancati senza icona (settimana) */
  _bins(rifiuti, width, withIcon) {
    return (rifiuti || [])
      .map((r) => `<span class="bw" title="${r.label}">${binSvg(r.color, width, withIcon ? r.icon : null)}</span>`)
      .join("");
  }

  _render() {
    const hass = this._hass;
    const ids = this._ids();
    const next = hass.states[ids.next];

    if (!next) {
      this.shadowRoot.innerHTML = `<ha-card><div class="warn">Calendario
        <b>${this._config.calendario}</b> non trovato. Controlla l'integrazione
        Centro Controllo Raccolta Differenziata.</div></ha-card>${this._style()}`;
      return;
    }

    const a = next.attributes;
    const week = a.settimana || [];
    const evening = a.modalita === "sera_prima";
    // Prossimo giorno in cui portare fuori i bidoni (con "sera prima" = giorno prima del ritiro)
    const exp = a.esposizione && a.esposizione.data ? a.esposizione : null;
    const expDay = exp ? week.find((d) => d.data === exp.data) : null;
    const nextWastes = expDay ? expDay.rifiuti
      : (a.rifiuti || []).map((label, i) => ({ label, icon: a.icone?.[i], color: a.colori?.[i] }));
    const title = this._config.titolo || `Differenziata ${this._config.calendario.replace(/_/g, " ")}`;
    const short = (iso) => { const d = parseDate(iso); return `${d.getDate()}/${d.getMonth() + 1}`; };

    let what = next.state;
    let when = "Nessun ritiro in programma";
    if (exp) {
      what = exp.testo;
      if (evening) {
        const n = exp.giorni_mancanti;
        const sera = n === 0 ? "Stasera" : n === 1 ? "Domani sera" : `${exp.giorno} sera`;
        when = `${sera} · ritiro ${exp.giorno_ritiro.toLowerCase()} ${short(exp.data_ritiro)}`;
      } else {
        when = `${relDays(exp.giorni_mancanti)} · ${exp.giorno} ${short(exp.data)}`;
      }
    } else if (a.data) {
      when = `${relDays(a.giorni_mancanti)} · ${a.giorno} ${short(a.data)}`;
    }

    const done = hass.states[ids.done]?.state === "on";
    const daEsporre = !!a.da_esporre;
    let action = "";
    if (daEsporre) {
      action = `<button class="btn" id="btnDone"><ha-icon icon="mdi:check"></ha-icon> Portati fuori</button>`;
    } else if (done && a.testo_promemoria) {
      action = `<button class="btn ok" id="btnUndo" title="Tocca per annullare">
                  <ha-icon icon="mdi:check-circle"></ha-icon> Fuori ✓</button>`;
    }

    const todayIso = week[0]?.data;
    const strip = week
      .map((d) => {
        const dt = parseDate(d.data);
        const isToday = d.data === todayIso;
        const isTarget = (d.data_ritiro || d.data) === a.data_promemoria && d.rifiuti.length;
        return `<div class="day ${isToday ? "today" : ""} ${isTarget ? "target" : ""}">
            <div class="dn">${GIORNI_BREVI[(dt.getDay() + 6) % 7]}</div>
            <div class="dd">${dt.getDate()}</div>
            <div class="di">${d.rifiuti.length ? this._bins(d.rifiuti, d.rifiuti.length > 1 ? 17 : 22, false) : `<span class="none">–</span>`}</div>
          </div>`;
      })
      .join("");

    let settings = "";
    if (this._config.mostra_impostazioni) {
      const chip = (key, icon, label) => {
        const on = hass.states[ids[key]]?.state === "on";
        return `<button class="chip ${on ? "on" : ""}" data-toggle="${ids[key]}">
                  <ha-icon icon="${icon}"></ha-icon>${label}</button>`;
      };
      const mode = hass.states[ids.mode]?.state;
      const time = (hass.states[ids.time]?.state || "20:00:00").slice(0, 5);
      settings = `
        <div class="sethead" id="setToggle">
          <ha-icon icon="mdi:cog-outline"></ha-icon><span>Impostazioni promemoria</span>
          <ha-icon class="chev ${this._settingsOpen ? "open" : ""}" icon="mdi:chevron-down"></ha-icon>
        </div>
        <div class="settings ${this._settingsOpen ? "" : "hidden"}">
          <div class="row">
            ${chip("push", "mdi:cellphone-message", "Push")}
            ${chip("alexa", "mdi:speaker", "Alexa")}
            ${chip("google", "mdi:google-assistant", "Google")}
          </div>
          <div class="row">
            <div class="seg">
              ${Object.entries(MODES)
                .map(([k, l]) => `<button class="${mode === k ? "on" : ""}" data-mode="${k}">${l}</button>`)
                .join("")}
            </div>
            <label class="time"><ha-icon icon="mdi:clock-outline"></ha-icon>
              <input type="time" id="time" value="${time}"></label>
          </div>
        </div>`;
    }

    this.shadowRoot.innerHTML = `
      <ha-card>
        <div class="head">
          <ha-icon icon="mdi:recycle"></ha-icon>
          <span>${title}</span>
        </div>
        <div class="hero ${daEsporre ? "alert" : ""}" id="hero">
          <div class="icons">${nextWastes.length ? this._bins(nextWastes, 44, true) :
            `<span class="bw empty">${binSvg("#9E9E9E", 44, null)}</span>`}</div>
          <div class="txt">
            <div class="what">${what}</div>
            <div class="when">${when}</div>
          </div>
          ${action}
        </div>
        <div class="week">${strip}</div>
        ${settings}
      </ha-card>
      ${this._style()}`;

    const $ = (s) => this.shadowRoot.querySelector(s);
    $("#hero")?.addEventListener("click", (e) => {
      if (!e.target.closest("button")) this._more(ids.next);
    });
    $("#btnDone")?.addEventListener("click", () => this._call("switch", "turn_on", { entity_id: ids.done }));
    $("#btnUndo")?.addEventListener("click", () => this._call("switch", "turn_off", { entity_id: ids.done }));
    $("#setToggle")?.addEventListener("click", () => {
      this._settingsOpen = !this._settingsOpen;
      $(".settings").classList.toggle("hidden", !this._settingsOpen);
      $(".chev").classList.toggle("open", this._settingsOpen);
    });
    this.shadowRoot.querySelectorAll("[data-toggle]").forEach((b) =>
      b.addEventListener("click", () => this._call("switch", "toggle", { entity_id: b.dataset.toggle }))
    );
    this.shadowRoot.querySelectorAll("[data-mode]").forEach((b) =>
      b.addEventListener("click", () =>
        this._call("select", "select_option", { entity_id: ids.mode, option: b.dataset.mode })
      )
    );
    $("#time")?.addEventListener("change", (e) =>
      this._call("time", "set_value", { entity_id: ids.time, time: `${e.target.value}:00` })
    );
  }

  _style() {
    return `<style>
      :host { --dh-surface: var(--domhouse-tile-icon-background, color-mix(in srgb, var(--primary-text-color) 18%, transparent)); }
      ha-card { padding: 16px; overflow: hidden; }
      .warn { color: var(--error-color); }
      .head { display:flex; align-items:center; gap:8px; font-weight:600; font-size:1.05em;
              color: var(--primary-text-color); margin-bottom:12px; text-transform: capitalize; }
      .head ha-icon { color: #27AE60; }
      .hero { display:flex; align-items:center; gap:14px; padding:12px; border-radius:14px;
              background: var(--dh-surface); cursor:pointer; flex-wrap: wrap; }
      .hero.alert { box-shadow: inset 0 0 0 2px var(--warning-color, #f39c12); }
      .icons { display:flex; }
      .icons { align-items:flex-end; }
      .icons .bw + .bw { margin-left: -6px; }
      .bin { position:relative; display:inline-block; flex:none; }
      .bin svg { display:block; }
      .bin .bi { position:absolute; display:flex; }
      .bw.empty { opacity:.5; }
      .dot { width:var(--s); height:var(--s); border-radius:50%; background:var(--c);
             display:inline-flex; align-items:center; justify-content:center; color:#fff;
             box-shadow: 0 0 0 2px var(--card-background-color, #fff); flex: none; }
      .dot ha-icon { --mdc-icon-size: calc(var(--s) * 0.58); }
      .txt { flex:1; min-width: 120px; }
      .what { font-size:1.25em; font-weight:700; color: var(--primary-text-color); line-height:1.2; }
      .when { color: var(--secondary-text-color); margin-top:2px; }
      .btn { border:none; border-radius:20px; padding:8px 14px; font-weight:600; cursor:pointer;
             background: var(--primary-color); color: var(--text-primary-color, #fff);
             display:inline-flex; align-items:center; gap:4px; font-size: .95em; }
      .btn.ok { background: #27AE60; }
      .btn ha-icon { --mdc-icon-size: 18px; }
      .week { display:grid; grid-template-columns: repeat(7, 1fr); gap:4px; margin-top:12px; }
      .day { text-align:center; padding:6px 2px; border-radius:10px; }
      .day.today { background: var(--dh-surface); }
      .day.target { box-shadow: inset 0 0 0 2px var(--primary-color); }
      .dn { font-size:.75em; color: var(--secondary-text-color); text-transform: uppercase; }
      .dd { font-weight:600; color: var(--primary-text-color); }
      .di { display:flex; flex-wrap:wrap; justify-content:center; align-items:flex-end; gap:1px; margin-top:4px; min-height:28px; }
      .di .dot { box-shadow:none; }
      .none { color: var(--disabled-text-color); }
      .sethead { display:flex; align-items:center; gap:8px; margin-top:12px; cursor:pointer;
                 color: var(--secondary-text-color); font-size:.9em; }
      .sethead span { flex:1; }
      .chev { transition: transform .2s; }
      .chev.open { transform: rotate(180deg); }
      .settings.hidden { display:none; }
      .settings .row { display:flex; gap:8px; margin-top:10px; flex-wrap:wrap; align-items:center; }
      .chip { border:1px solid var(--divider-color); background:none; border-radius:16px; padding:6px 12px;
              color: var(--secondary-text-color); cursor:pointer; display:inline-flex; gap:4px; align-items:center; }
      .chip ha-icon { --mdc-icon-size:18px; }
      .chip.on { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color, #fff); }
      .seg { display:inline-flex; border:1px solid var(--divider-color); border-radius:16px; overflow:hidden; }
      .seg button { border:none; background:none; padding:6px 12px; cursor:pointer; color: var(--secondary-text-color); }
      .seg button.on { background: var(--primary-color); color: var(--text-primary-color, #fff); }
      .time { display:inline-flex; align-items:center; gap:4px; color: var(--secondary-text-color); margin-left:auto; }
      .time input { background:none; border:1px solid var(--divider-color); border-radius:8px; padding:4px 6px;
                    color: var(--primary-text-color); font: inherit; }
    </style>`;
  }
}

class DomHouseDifferenziataCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this.innerHTML = `
        <div id="f"></div>
        <div style="text-align:center;padding:14px 0 2px;font-size:12px;color:var(--secondary-text-color);">
          Salvatore Lentini · <a href="https://www.domhouse.it" target="_blank" rel="noopener noreferrer"
          style="color:var(--primary-color);text-decoration:none;">DomHouse.it</a> · v${CARD_VERSION}</div>`;
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) =>
        ({ calendario: "Calendario", titolo: "Titolo (facoltativo)", mostra_impostazioni: "Mostra impostazioni promemoria" })[s.name];
      this._form.addEventListener("value-changed", (e) => {
        this._config = e.detail.value;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
      });
      this.querySelector("#f").appendChild(this._form);
    }
    const cals = findCalendars(this._hass);
    this._form.hass = this._hass;
    this._form.data = { mostra_impostazioni: true, ...this._config };
    this._form.schema = [
      { name: "calendario", required: true,
        selector: { select: { mode: "dropdown", custom_value: true, options: cals.map((c) => ({ value: c, label: c })) } } },
      { name: "titolo", selector: { text: {} } },
      { name: "mostra_impostazioni", selector: { boolean: {} } },
    ];
  }
}

customElements.define("domhouse-differenziata-card", DomHouseDifferenziataCard);
customElements.define("domhouse-differenziata-card-editor", DomHouseDifferenziataCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "domhouse-differenziata-card",
  name: "DomHouse Differenziata Card",
  description: "Prossimo ritiro, settimana e conferma 'Portati fuori' per il Centro Controllo Raccolta Differenziata.",
  preview: true,
  documentationURL: "https://github.com/SalvatoreITA/domhouse-differenziata-card",
});

console.info(`%c DOMHOUSE-DIFFERENZIATA-CARD %c v${CARD_VERSION} `,
  "background:#27AE60;color:#fff;font-weight:700", "background:#333;color:#fff");
