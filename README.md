# Brazil Tax Reform Calculator (CBS and IBS, 2027 to 2033)

**Live:** [reformatributaria.godatablue.com](https://reformatributaria.godatablue.com)

Brazil is replacing five consumption taxes (PIS, COFINS, IPI, ICMS and ISS) with two new VAT-style taxes, **CBS** (federal) and **IBS** (state and municipal), phased in from 2026 to 2033. Business owners keep asking one question: *how much will my invoice cost, year by year?*

This calculator answers it for 24 sectors and three tax regimes (Lucro Presumido, Lucro Real and Simples Nacional), from the seller's and the buyer's side, and exports the full simulation to Excel.

## Engineering highlights

- **Zero-dependency calculation engine** (`src/engine.js`) shared by the browser and Node.
- **32 automated tests** plus a sweep of **8,928 input combinations** that checks invariants on every scenario.
- **Independent reference implementation** in Python (`tests/referencia.py`) that recomputes **6,000 cases** and compares them with the engine: maximum difference R$ 0.000000.
- **Every rule traced to an official source** (law article, court decision or regulator resolution), listed on the site and in [`docs/REGRAS-pt.md`](docs/REGRAS-pt.md).
- **Ambiguous points made explicit**: where the law is not settled, the calculator uses the official default and lets the user switch scenarios on screen.
- **Excel export without libraries** (`src/xlsx.js` writes the .xlsx format directly).
- **Static build** (`build.js`) that generates the home page and one SEO page per sector, with structured data, sitemap and robots.txt. No server, no database.

## Run it

```bash
node tests/engine.test.js     # 32 tests + 8,928-combination sweep
python3 tests/referencia.py   # independent Python check of 6,000 cases
node build.js                 # builds dist/ (25 static pages)
```

Open `dist/index.html` or serve `dist/` with any static file server.

## Project layout

| Path | What it is |
| --- | --- |
| `src/engine.js` | Tax engine: transition rules year by year, sector reductions, Simples Nacional tables, buyer credit |
| `src/setores.js` | Sectors, rate reductions and page texts |
| `src/app.js`, `src/style.css` | User interface (typical month, full year, month by month) |
| `src/xlsx.js` | Dependency-free Excel writer |
| `build.js` | Static site generator with SEO pages |
| `tests/` | Engine tests and the independent Python reference |
| `docs/REGRAS-pt.md` | Every rule and its legal source (Portuguese) |

The site and the rules documentation are in Portuguese, because the users are Brazilian businesses.

## Disclaimer

The simulation is informational and does not replace advice from a tax professional.

---

Built by [Rodrigo Reis](https://www.linkedin.com/in/rodrigoreisbr/) · More projects and case studies at [godatablue.com](https://www.godatablue.com/en/projects/).
