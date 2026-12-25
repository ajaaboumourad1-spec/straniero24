# Straniero 24

Sito di notizie in italiano e arabo. Serve solo Node 20 o superiore, senza altre installazioni.

## Pubblicare un articolo

1. Crea la bozza: `node nuovo.mjs nome-articolo` (oppure aggiungi una data futura: `node nuovo.mjs nome-articolo 2027-01-05`).
2. Apri il file in `contenuti/articoli/` e scrivi il testo italiano, poi quello arabo sotto `<!-- AR -->`. Le due versioni devono avere gli stessi paragrafi.
3. Togli il `_` dal nome del file.
4. Controlla con `node costruisci.mjs`. Se qualcosa manca, un messaggio dice quale file correggere.

Un articolo con data futura esce da solo quel giorno, se il sito viene ricostruito ogni giorno (lo fa `.github/workflows/pubblica.yml`). `evidenza: si` mette l'articolo in apertura tra quelli dello stesso giorno.

Con `automatico: si` nell'intestazione, l'articolo mostra l'avviso che è stato scritto con l'intelligenza artificiale e pubblicato senza revisione umana. Dopo averlo riletto, togli quella riga.

## Google

In `config.json`, `google_verifica` contiene il codice di Google Search Console. Se correggi un articolo già uscito, aggiungi `aggiornato: AAAA-MM-GG` nell'intestazione.

## Foto

Ogni articolo usa la foto del suo tema. Per sceglierne un'altra scrivi `foto: nome` nell'intestazione, con un nome presente in `contenuti/foto.json`. Per aggiungere una foto servono autore, licenza e pagina di origine in quel file, più tre immagini in `assets/foto/`: `nome-1280.webp` (1280x800), `nome-640.webp` (640x400) e `nome-og.jpg` (1200x630). Usa solo foto tue o con licenza libera.

## Impostazioni

In `config.json`: indirizzo del sito (`url`, necessario per sitemap e RSS), email, temi e agenda delle date.

## Prima di andare online

- Su GitHub: rendi pubblico il repository e scegli "GitHub Actions" in Settings > Pages. Finché il repository è privato, la pubblicazione è spenta.
- Se compri un dominio, scrivi il nuovo indirizzo in `config.json`.
- Aggiungi email di contatto, informativa privacy e dati del titolare.
- Fai rileggere i testi arabi a una persona madrelingua.
- Chiedi a un consulente se serve registrare la testata in tribunale: una pubblicazione periodica regolare può richiederlo.
