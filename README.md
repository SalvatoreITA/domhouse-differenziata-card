# ♻️ DomHouse Differenziata Card

[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/integration)
[![version](https://img.shields.io/badge/version-v1.3.1-blue.svg)](https://github.com/SalvatoreITA/domhouse-differenziata-card/releases)
[![license](https://img.shields.io/badge/license-MIT-yellow.svg)](LICENSE)
[![maintainer](https://img.shields.io/badge/maintainer-Salvatore_Lentini_--_DomHouse.it-green.svg)](https://www.domhouse.it)

## 📖 Descrizione

Card Lovelace per il custom component **[Centro Controllo Raccolta Differenziata](https://github.com/SalvatoreITA/Centro-Controllo-Differenziata)**: vedi a colpo d'occhio quale bidone portare fuori e tutta la settimana.

![Anteprima della card](images/preview.png)

## ✨ Caratteristiche

- **Prossimo bidone in grande**, con il colore che hai scelto e l'icona del rifiuto.
- **Settimana completa** con i bidoni colorati, anche più di uno al giorno.
- **Pulsante "Portati fuori"** per confermare, con un altro tocco annulli.
- **Impostazioni a scomparsa**: Push, Alexa, Google, orario e modalità del promemoria.
- **Si configura da sola**: scegli il calendario e trova tutte le entità.
- **Editor grafico**, senza scrivere YAML.
- **Tema chiaro e scuro**: usa i colori del tuo tema.
- **Nessuna dipendenza**: non servono altre card.

## 📋 Requisiti

Serve il custom component **[Centro Controllo Raccolta Differenziata](https://github.com/SalvatoreITA/Centro-Controllo-Differenziata)**.

## 📦 Installazione

### Opzione A — HACS (consigliata)

1. In HACS apri il menu **⋮ → Repository personalizzati**.
2. Incolla `https://github.com/SalvatoreITA/domhouse-differenziata-card`, tipo **Dashboard**, poi **Aggiungi**.
3. Cerca **DomHouse Differenziata Card** e scaricala.
4. Ricarica la pagina del browser (**Ctrl + F5**).

### Opzione B — Manuale

1. Copia `domhouse-differenziata-card.js` nella cartella `config/www/`.
2. Vai in **Impostazioni → Plance → ⋮ → Risorse** e aggiungi:
   - URL: `/local/domhouse-differenziata-card.js?v=1.3.1`
   - Tipo: **Modulo JavaScript**
3. Ricarica la pagina del browser (**Ctrl + F5**).

> ℹ️ Se non vedi la voce **Risorse**, attiva la **Modalità avanzata** nel tuo profilo utente.

## ⚙️ Configurazione

Modifica la plancia → **Aggiungi scheda** → cerca **DomHouse Differenziata Card** e scegli il calendario.

In YAML:

```yaml
type: custom:domhouse-differenziata-card
calendario: casa
titolo: Raccolta Differenziata
mostra_impostazioni: true
```

| Opzione | Obbligatoria | Default | Descrizione |
| ----- | ----- | ----- | ----- |
| `calendario` | Sì | primo trovato | Il nome del calendario come compare negli entity_id, es. `casa`. |
| `titolo` | No | `Differenziata <calendario>` | Titolo della card. |
| `mostra_impostazioni` | No | `true` | Mostra la sezione *Impostazioni promemoria*. |

I colori dei bidoni si scelgono nell'integrazione, da **Configura → Colori dei bidoni**.

## 🔧 Problemi comuni

- **"Custom element doesn't exist"**: la risorsa non è caricata. Ricarica con **Ctrl + F5** e controlla che sia presente in **Risorse**.
- **"Calendario non trovato"**: installa e configura prima Centro Controllo Raccolta Differenziata, poi scegli di nuovo il calendario.
- **I bidoni sono un giorno prima del ritiro**: è la modalità *Sera prima*, che li mostra quando vanno portati fuori. Per vederli nel giorno del ritiro scegli *Giorno stesso*.
- **Vedo ancora la versione vecchia dopo un aggiornamento**: svuota la cache del browser o dell'app. Con l'installazione manuale cambia anche il numero dopo `?v=`.

## ☕ Supporta il Progetto

Ogni piccolo supporto fa un'enorme differenza: mi aiuta a mantenere vivo l'entusiasmo e mi stimola a creare e condividere nuove soluzioni per la community. Grazie di cuore per il tuo aiuto! 🚀

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/salvatore_dh)

## 📄 Licenza

Distribuita con licenza [MIT](LICENSE).

## ❤️ Crediti
Sviluppato da [Salvatore Lentini - DomHouse.it](https://www.domhouse.it)
