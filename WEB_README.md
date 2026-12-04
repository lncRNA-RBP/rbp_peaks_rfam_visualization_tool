# RBP × Rfam data — web development reference

Everything a web front end or API needs to read the ENCORE RBP × Rfam hit data
from MySQL. It covers **only these six tables**:

| Table | One row per | Owned by |
|---|---|---|
| `encore_rbps` | RBP | pre-existing, read-only lookup |
| `rbp_metadata` | RBP (name card) | ingest loader |
| `rfam_family` | Rfam family | ingest loader |
| `rbp_peak` | cmsearch hit (peak × family × model offset) | ingest loader |
| `peak_structures` | RBP × family (structure files) | ingest loader |
| `encore_cell_lines` | cell line (id → name lookup) | pre-existing, read-only lookup |

The database holds other tables (transcripts, GENCODE, RefSeq JSON, …); they are
out of scope here. For how the data is parsed and loaded, see [README.md](README.md).

---

## Connection

- Database: **`lncRNA_RBP_DB`** — uppercase `DB`. The server is case-sensitive;
  `lncRNA_RBP_db` fails with `Unknown database`.
- MySQL **8.4**, InnoDB, `utf8mb4`.
- Host/port/user: see `DB_CONFIG` in [table_creation.py](table_creation.py).
  Don't copy credentials into front-end code — the web app should connect
  server-side, ideally as a read-only user.
- **The web app should never write to these tables.** All writes go through
  `parse_rbp_folder.py`.

---

## Relationships

```mermaid
erDiagram
    encore_rbps ||--o| rbp_metadata : "has card"
    encore_rbps ||--o{ rbp_peak : "has hits"
    rfam_family ||--o{ rbp_peak : "matched by"
    encore_rbps ||--o{ peak_structures : "has structures"
    rfam_family ||--o{ peak_structures : "drawn as"

    encore_rbps {
        int rbp_id PK
        varchar rbp_name UK "EFTUD2"
    }
    rbp_metadata {
        int rbp_id PK,FK
        varchar rbp_full_name
        text rbp_description
        varchar cell_list "1,2"
        int peak_count "total eCLIP peaks"
        int hit_count "Rfam hits = rbp_peak rows"
        varchar species "Homo Sapiens"
        varchar rbp_domain
    }
    rfam_family {
        int rfam_id PK
        char accession UK "RF00020"
        varchar family_id "U5"
        varchar rfam_svg_file "RF00020.svg"
    }
    peak_structures {
        int rbp_id PK,FK
        int rfam_id PK,FK
        varchar sto_file
        varchar svg_file
    }
    rbp_peak {
        bigint peak_id PK
        int rbp_id FK
        int rfam_id FK
        varchar peak_name
        float bit_score
        double evalue
    }
```

Join keys, in words:

- `rbp_peak.rbp_id`, `rbp_metadata.rbp_id`, `peak_structures.rbp_id` → `encore_rbps.rbp_id`
- `rbp_peak.rfam_id`, `peak_structures.rfam_id` → `rfam_family.rfam_id`
- `rbp_peak` ↔ `peak_structures`: join on **both** `rbp_id` and `rfam_id`.

**Optional relationships — always `LEFT JOIN` these:**

- `rbp_metadata` — an RBP may have no card.
- `peak_structures` — a family may have no structure files for a given RBP.

**Not every RBP has data.** `encore_rbps` lists all 168 ENCORE RBPs, but only the
RBPs whose folders have been loaded have rows in `rbp_peak`. Inner-join to
`rbp_peak` (query 1 below) to list only RBPs that have hits.

---

## Which identifier to use where

| Purpose | Use | Don't use | Why |
|---|---|---|---|
| RBP in a URL | `rbp_name` (`/rbp/EFTUD2`) | — | Unique and human-readable. `rbp_id` also works. |
| Family in a URL | `accession` (`/family/RF00020`) | `family_id`, `rfam_id` | `accession` is Rfam's stable ID. `family_id` is a label Rfam can rename and is **not unique**; `rfam_id` is an internal auto-increment that changes if the table is rebuilt. |
| Hit in a URL | `peak_id` | `peak_name` | `peak_name` is not unique — one peak can hit several families, or one family at several offsets. |
| Joins, API internals | `rbp_id`, `rfam_id` | — | Indexed integer keys. |

`peak_id` values are **not contiguous** — reloads leave gaps (today they start at
61, not 1). Never infer row counts or ordering from them.

---

## Table reference

### `encore_rbps`

The master list of ENCORE RBPs. Pre-existing; read-only.

| Column | Type | Null | Description | Example |
|---|---|---|---|---|
| `rbp_id` | `INT` | no | Primary key. Not auto-increment. | `36` |
| `rbp_name` | `VARCHAR(50)` | no | Gene symbol, **unique**. | `EFTUD2` |

### `rbp_metadata`

The RBP's name card. At most one row per RBP.

| Column | Type | Null | Description | Example |
|---|---|---|---|---|
| `rbp_id` | `INT` | no | Primary key and FK → `encore_rbps`. | `36` |
| `rbp_full_name` | `VARCHAR(255)` | yes | Full protein name. | `Elongation Factor Tu GTP Binding Domain Containing 2` |
| `rbp_description` | `TEXT` | yes | Paragraph describing function. Can be long, and contains colons and parentheses — render as text, never as HTML. | `The RNA-binding protein EFTUD2 (…) is a highly conserved GTPase that …` |
| `cell_list` | `VARCHAR(45)` | yes | Comma-separated `encore_cell_lines.cell_line_id` values. Curated by hand. Resolve each id to `cell_line_name` for display. | `1,2` |
| `peak_count` | `INT UNSIGNED` | yes | **Total eCLIP peaks for this RBP, hit or not** — loaded from the name cards. **Not** derivable from `rbp_peak`, which only holds peaks that matched a family. | `1278` |
| `hit_count` | `INT UNSIGNED` | yes | **Rfam hits for this RBP = `rbp_peak` row count** (a peak hitting several families counts once per hit). Derived, maintained by the loader — do not edit. | `15` |
| `species` | `VARCHAR(45)` | yes | Species name, curated by hand. | `Homo Sapiens` |
| `rbp_domain` | `VARCHAR(255)` | yes | RNA-binding domain(s). From the name cards once they carry it — NULL until then. | `RRM` |

### `rfam_family`

One row per Rfam family seen in any loaded RBP's hits.

| Column | Type | Null | Description | Example |
|---|---|---|---|---|
| `rfam_id` | `INT UNSIGNED` | no | Primary key, auto-increment. Internal — see identifier table. | `1` |
| `accession` | `CHAR(7)` | no | Rfam accession, **unique**, always `RF` + 5 digits. | `RF00020` |
| `family_id` | `VARCHAR(64)` | no | Rfam short name, for display. May contain `_` and `-`. **Not unique.** | `U5`, `mir-939`, `sno_ZL8` |
| `rfam_svg_file` | `VARCHAR(255)` | yes | File name of the family's structure diagram, now named by accession. Served from `structures/families/`. NULL if none. | `RF00020.svg` |

Link out to Rfam with `https://rfam.org/family/{accession}`.

### `peak_structures`

Structure files for one RBP × family. They are RBP-specific — built from that
RBP's peaks — so they live here rather than on `rfam_family`.

| Column | Type | Null | Description | Example |
|---|---|---|---|---|
| `rbp_id` | `INT` | no | Composite PK part 1, FK → `encore_rbps`. | `36` |
| `rfam_id` | `INT UNSIGNED` | no | Composite PK part 2, FK → `rfam_family`. | `1` |
| `sto_file` | `VARCHAR(255)` | yes | Stockholm alignment of this RBP's peaks against the family. Plain text. Served from `structures/<RBP>/sto/`. | `new_cm_1.original.sto` |
| `svg_file` | `VARCHAR(255)` | yes | R2R structure diagram for this RBP's alignment. Served from `structures/<RBP>/peak_structures/`. | `new_cm_1.R2R.sto.svg` |

### `rbp_peak`

The core data: one row per cmsearch hit. The same peak can appear in several
rows — against different families, or the same family at different model offsets.

| Column | Type | Null | Description | Example |
|---|---|---|---|---|
| `peak_id` | `BIGINT UNSIGNED` | no | Primary key, auto-increment. Not contiguous. | `61` |
| `rbp_id` | `INT` | no | FK → `encore_rbps`. | `36` |
| `rfam_id` | `INT UNSIGNED` | no | FK → `rfam_family`. | `1` |
| `peak_name` | `VARCHAR(128)` | no | eCLIP peak ID, without the RBP suffix. Not unique on its own. | `SEQ12465` |
| `eclip_score` | `FLOAT` | yes | eCLIP peak score. | `5.02` |
| `chromosome` | `VARCHAR(32)` | yes | Chromosome of the peak. | `chr1` |
| `chrom_start` | `INT` | yes | Peak start, **genomic, 1-based inclusive**. | `44731065` |
| `chrom_end` | `INT` | yes | Peak end, **genomic, 1-based inclusive**. | `44731164` |
| `strand` | `CHAR(1)` | yes | Genomic strand of the peak: `+` or `-`. | `-` |
| `homer_annotation` | `VARCHAR(255)` | yes | HOMER genomic annotation, free text. | `promoter-TSS`, `TTS`, `U5\|snRNA\|snRNA` |
| `model_type` | `VARCHAR(8)` | yes | `cm` or `hmm`. | `cm` |
| `mdl_from` | `INT` | no | Hit start in the Rfam model, 1-based inclusive. | `7` |
| `mdl_to` | `INT` | yes | Hit end in the Rfam model, 1-based inclusive. | `105` |
| `seq_from` | `INT` | no | Hit start **within the peak sequence** — not genomic. | `1` |
| `seq_to` | `INT` | yes | Hit end **within the peak sequence** — not genomic. | `99` |
| `hit_strand` | `CHAR(1)` | yes | Strand of the hit relative to the peak sequence: `+` or `-`. | `+` |
| `trunc` | `VARCHAR(8)` | yes | Truncation: `no`, `5'`, `3'`, or `5'&3'`. Values contain apostrophes and `&` — escape for HTML. | `5'&3'` |
| `pipeline_pass` | `TINYINT UNSIGNED` | yes | cmsearch pipeline pass number. | `4` |
| `gc` | `FLOAT` | yes | GC fraction of the hit, 0–1. | `0.35` |
| `bias` | `FLOAT` | yes | Composition bias correction, bits. | `0.0` |
| `bit_score` | `FLOAT` | yes | Hit score in bits. **Higher is better.** | `77.9` |
| `evalue` | `DOUBLE` | yes | E-value. **Lower is better.** Can be extremely small. | `2.3e-14` |
| `inc` | `CHAR(1)` | yes | `!` = passes the inclusion threshold, `?` = reported but below it. | `!` |
| `refseq_accession` | `VARCHAR(32)` | yes | Overlapping RefSeq transcript. NULL when there is none. | `NR_002755` |

---

## Value formats and display notes

**Coordinates.** All coordinates are stored exactly as written by the pipeline.

- `chrom_start` / `chrom_end` are 1-based inclusive, so
  `{chromosome}:{chrom_start}-{chrom_end}` is a valid UCSC/IGV position string
  as-is: `chr1:44731065-44731164`. Peak length is `chrom_end - chrom_start + 1`.
- For BED or any other 0-based half-open format, use `chrom_start - 1` as the
  start and `chrom_end` unchanged as the end.
- `seq_from` / `seq_to` are offsets into the extracted peak sequence, **not**
  genome positions. To place a hit on the genome, assuming the peak sequence was
  extracted on the peak's own strand:
  - peak `strand = '+'`: `chrom_start + seq_from - 1` … `chrom_start + seq_to - 1`
  - peak `strand = '-'`: `chrom_end - seq_to + 1` … `chrom_end - seq_from + 1`

  That assumption fits the data — U5 and U6 hits read `hit_strand = '+'` on
  peaks of either strand — but confirm it with the pipeline owner before
  drawing hits on a genome browser.
- `mdl_from` / `mdl_to` are positions in the Rfam model, for alignment or
  structure views only.

**Scores.**

- Sort by `bit_score DESC`, or equivalently `evalue ASC`, for "best hits first".
- Format `evalue` in scientific notation (`2.3e-14`). Values go well below
  `1e-40` for strong snRNA hits. JavaScript `Number` handles that fine; just
  don't force it through a 32-bit float.
- `FLOAT` columns (`eclip_score`, `gc`, `bias`, `bit_score`) can come back with
  float noise from some drivers, e.g. `77.9000015`. Round for display: one
  decimal for `bit_score` and `bias`, two for `eclip_score` and `gc`.
- `peak_id` is `BIGINT`; current values are far below 2^53, so JS numbers are
  safe. If your driver returns BIGINT as a string, that's fine too.

**Text fields.**

- `homer_annotation` can be pipe-delimited (`U5|snRNA|snRNA`); split on `|` if
  you want tags.
- `trunc` contains `'` and `&` — HTML-escape it (your template engine should
  already do this).
- `refseq_accession` links to `https://www.ncbi.nlm.nih.gov/nuccore/{refseq_accession}`.
- NULL means "not applicable / not present", never an empty string.

**Structure files.**

- `rfam_family.rfam_svg_file`, `peak_structures.sto_file` and
  `peak_structures.svg_file` hold **bare file names only**, not paths or URLs.
- Files live in the repo-root `structures/` tree, laid out by **RBP name** and
  by kind. The folder is now keyed by `rbp_name` (no `sample_<n>_` prefix), so
  the web layer maps a bare file name to its URL from the RBP/accession alone:

  | DB column | On disk | Served at |
  |---|---|---|
  | `rfam_family.rfam_svg_file` | `structures/families/<file>` | `/static/structures/families/<file>` |
  | `peak_structures.svg_file` | `structures/<RBP>/peak_structures/<file>` | `/static/structures/<RBP>/peak_structures/<file>` |
  | `peak_structures.sto_file` | `structures/<RBP>/sto/<file>` | `/static/structures/<RBP>/sto/<file>` |

  where `<RBP>` is `encore_rbps.rbp_name` (e.g. `EFTUD2`) and `<file>` is the
  stored bare file name (e.g. `RF00020.svg`, `new_cm_1.R2R.sto.svg`).
- Peak file names repeat across RBPs: every RBP has its own `new_cm_1.original.sto`.
  Always resolve a peak file under that RBP's folder, never globally. The family
  SVG (`structures/families/`) is global — one diagram per accession, shared
  across every RBP that hits the family.
- SVGs can be served as `<img>` or inlined; `.sto` files are plain text and
  should be served as `text/plain` or parsed.
- `rfam_svg_file` is a single value per family, even when several RBPs hit it.
  The per-RBP drawing is `peak_structures.svg_file`.

---

## Common queries

All tested against the live database. Parameters use `%s` placeholders
(Python/`mysql-connector` style); swap for `?` or named parameters as your driver
requires. Always use parameters — never string-interpolate user input.

### 1. RBP index — RBPs that have hits

`peak_count` and `hit_count` are stored on `rbp_metadata` (the loader maintains
them), so read them directly rather than recomputing. The inner join to
`rbp_peak` still restricts the list to RBPs that actually have hits, and
`family_count` is the one count not stored.

```sql
SELECT r.rbp_id, r.rbp_name, m.rbp_full_name,
       m.peak_count, m.hit_count,
       COUNT(DISTINCT p.rfam_id) AS family_count
FROM encore_rbps r
JOIN rbp_peak p          ON p.rbp_id = r.rbp_id
LEFT JOIN rbp_metadata m ON m.rbp_id = r.rbp_id
GROUP BY r.rbp_id, r.rbp_name, m.rbp_full_name, m.peak_count, m.hit_count
ORDER BY r.rbp_name;
```

`peak_count` (total eCLIP peaks, hit or not) and `hit_count` (Rfam hits =
`rbp_peak` rows) are different numbers: `peak_count` is typically far larger,
since most peaks match no family. For EFTUD2, `peak_count = 1278` but
`hit_count = 15`.

### 2. RBP page header — the name card

```sql
SELECT r.rbp_id, r.rbp_name, m.rbp_full_name, m.rbp_description,
       m.species, m.cell_list, m.rbp_domain, m.peak_count, m.hit_count
FROM encore_rbps r
LEFT JOIN rbp_metadata m ON m.rbp_id = r.rbp_id
WHERE r.rbp_name = %s;
```

`cell_list` is a comma-separated list of `encore_cell_lines.cell_line_id`
values; resolve each to `cell_line_name` for display:

```sql
SELECT cell_line_id, cell_line_name FROM encore_cell_lines;
```

### 3. RBP page — families it hits, with structure files

```sql
SELECT f.rfam_id, f.accession, f.family_id, f.rfam_svg_file,
       s.sto_file, s.svg_file,
       COUNT(*)         AS hit_count,
       MAX(p.bit_score) AS best_bit_score,
       MIN(p.evalue)    AS best_evalue
FROM rbp_peak p
JOIN rfam_family f          ON f.rfam_id = p.rfam_id
LEFT JOIN peak_structures s ON s.rbp_id = p.rbp_id AND s.rfam_id = p.rfam_id
WHERE p.rbp_id = %s
GROUP BY f.rfam_id, f.accession, f.family_id, f.rfam_svg_file, s.sto_file, s.svg_file
ORDER BY best_bit_score DESC;
```

### 4. Hits table for one RBP × family (paginated)

The primary access path. It is served by the index
`ix_rbp_rfam (rbp_id, rfam_id, bit_score DESC)`, so filtering and sorting need no
filesort.

```sql
SELECT peak_id, peak_name, chromosome, chrom_start, chrom_end, strand,
       homer_annotation, eclip_score, mdl_from, mdl_to, seq_from, seq_to,
       hit_strand, trunc, bit_score, evalue, inc, refseq_accession
FROM rbp_peak
WHERE rbp_id = %s AND rfam_id = %s
ORDER BY bit_score DESC
LIMIT %s OFFSET %s;
```

Keep `WHERE rbp_id = … AND rfam_id = …` with `ORDER BY bit_score DESC` to stay
on the index. Filtering or sorting on other columns still works, but is not
index-backed.

### 5. Family page — which RBPs hit it

Index-backed too: `uk_rfam_accession` resolves the accession, then the
`fk_rbp_peak_rfam` index finds that family's hits.

```sql
SELECT r.rbp_id, r.rbp_name,
       COUNT(*)         AS hit_count,
       MAX(p.bit_score) AS best_bit_score
FROM rbp_peak p
JOIN rfam_family f ON f.rfam_id = p.rfam_id
JOIN encore_rbps r ON r.rbp_id = p.rbp_id
WHERE f.accession = %s
GROUP BY r.rbp_id, r.rbp_name
ORDER BY best_bit_score DESC;
```

### 6. Single hit detail

```sql
SELECT p.*, r.rbp_name, f.accession, f.family_id
FROM rbp_peak p
JOIN encore_rbps r ON r.rbp_id = p.rbp_id
JOIN rfam_family f ON f.rfam_id = p.rfam_id
WHERE p.peak_id = %s;
```

---

## Example API row

A hit from query 4, as JSON:

```json
{
  "peak_id": 61,
  "peak_name": "SEQ12465",
  "chromosome": "chr1",
  "chrom_start": 44731065,
  "chrom_end": 44731164,
  "strand": "-",
  "homer_annotation": "promoter-TSS",
  "eclip_score": 5.02,
  "mdl_from": 7,
  "mdl_to": 105,
  "seq_from": 1,
  "seq_to": 99,
  "hit_strand": "+",
  "trunc": "5'&3'",
  "bit_score": 77.9,
  "evalue": 2.3e-14,
  "inc": "!",
  "refseq_accession": "NR_002755"
}
```

---

## If the schema changes

Column definitions and comments live in [schema.sql](schema.sql), and the live
database mirrors them. Check the live structure at any time:

```sql
SELECT table_name, column_name, column_type, is_nullable, column_comment
FROM information_schema.columns
WHERE table_schema = 'lncRNA_RBP_DB'
  AND table_name IN ('encore_rbps','rbp_metadata','rfam_family','rbp_peak','peak_structures')
ORDER BY table_name, ordinal_position;
```
