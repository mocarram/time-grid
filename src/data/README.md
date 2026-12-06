# Data

Static data the app ships with. Nothing here is fetched from a third party at
run time.

| File | What | Source |
| --- | --- | --- |
| `abbreviations.ts` | Common zone abbreviations (PST, CET, IST) | Hand-written |
| `popular-cities.ts` | Cities shown before the user types | Hand-written |
| `places-file.ts` | URL of the place list, `public/data/places.<hash>.json` | Generated |
| `zone-country.ts` | Each zone's country, for naming the device zone | Generated |

## Place list

Built by `scripts/build-places.mjs` from [GeoNames](https://www.geonames.org/)
(CC BY 4.0: the app credits GeoNames in the footer and the Add dialog). It
holds every place with 100,000 people or more, plus every capital and first-level
seat (about 7,500 places, near 100 KB gzipped). The file name carries a content
hash and is served with a one-year immutable cache.

To refresh it, download the three source files into an empty folder outside
the repository, then build:

```bash
mkdir -p /tmp/geonames && cd /tmp/geonames
curl -fsSO https://download.geonames.org/export/dump/cities15000.zip
curl -fsSO https://download.geonames.org/export/dump/countryInfo.txt
curl -fsSO https://download.geonames.org/export/dump/admin1CodesASCII.txt
unzip -o cities15000.zip
```

```bash
npm run data:places -- /tmp/geonames
```

The script treats the files as untrusted input. It keeps a row only when it has
19 columns, a name of 1 to 80 characters with no control or bidirectional
characters, a known country and a zone this Node can format. The output is plain
JSON; the loader (`src/infrastructure/places/load.ts`) checks its shape again
before use.
