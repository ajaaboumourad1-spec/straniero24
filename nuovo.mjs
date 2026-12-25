// Crea la bozza di un articolo: node nuovo.mjs nome-articolo [AAAA-MM-GG]
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const [nome, data = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date())] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(nome ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
  console.error('Uso: node nuovo.mjs nome-articolo [AAAA-MM-GG]  (minuscole, numeri e trattini)');
  process.exit(1);
}
// Il trattino basso iniziale tiene la bozza fuori dal sito finché non lo togli
const file = `contenuti/articoli/_${data}-${nome}.md`;
writeFileSync(fileURLToPath(new URL(file, import.meta.url)), `---
data: ${data}
tema: vita
titolo_it: 
titolo_ar: 
sommario_it: 
sommario_ar: 
fonte: Nome della fonte | https://
---
Primo paragrafo in italiano.

## Titolo di sezione

- Punto uno
- Punto due
<!-- AR -->
الفقرة الأولى بالعربية.

## عنوان القسم

- النقطة الأولى
- النقطة الثانية
`, { flag: 'wx' });
console.log(`Creato ${file}. Quando è pronto, togli il "_" dal nome del file.`);
