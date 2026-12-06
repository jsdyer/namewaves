# Name Waves

Search Canada and seven provinces. Compare peak counts or browse the historical top names in Manitoba and Newfoundland and Labrador. [Open Name Waves](https://coolcode.ca/namewaves/) · [Saved name histories](https://coolcode.ca/namewaves/results/)

<!-- coolcode:guide -->
Look up Jeffrey in Nova Scotia’s male series or enter another first name. Move the year slider or tap the chart to read a year and jump to its table row. Count bars scale to the highest published count. In a ranking archive the bar shows the best position for that spelling, with first place tallest. Grey marks preserve years without a plotted value. The annual table shows counts, tied ranks and gaps. A gap can mean a suppressed count or a name outside that year’s published list. Cross-region summaries compare each region’s own published peak. Canadian totals include the provinces. Québec counts children eligible for family benefits, including arrivals from outside the province.
Choose Manitoba to browse its 2005–2019 top tens or Newfoundland and Labrador for its 2003–2020 top 100. Try Jackson and select a year to explore other names. A position belongs to the full spelling group. These historical lists provide ranks only. A missing entry means the name was outside the published list and cannot be treated as zero.
<!-- /coolcode:guide -->

## Sources and interpretation

- [Statistics Canada, Table 17-10-0147-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710014701) supplies national frequency and rank by sex at birth from 1991. The source removes accents, suppresses small frequencies and imputes some small Québec counts. See the table’s notes and [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence).
- [Nova Scotia Top Twenty Baby Names](https://data.novascotia.ca/Population-and-Demographics/NS-Top-Twenty-Baby-Names-1920-Current/emf8-vmuy) covers 1920 onward and reports its top twenty names for each sex. [Nova Scotia Open Government Licence](https://novascotia.ca/opendata/licence.asp).
- [Ontario female](https://data.ontario.ca/dataset/ontario-top-baby-names-female) and [male](https://data.ontario.ca/dataset/ontario-top-baby-names-male) series publish counts of five or more. Their first published years differ. [Open Government Licence – Ontario](https://www.ontario.ca/page/open-government-licence-ontario).

- BC Vital Statistics publishes counts of five or more in its historical boys’ and girls’ files. Alberta publishes counts down to one in its two workbooks. Alberta ranks come from the workbook.
- Retraite Québec publishes the names of children eligible for family benefits. Annual values marked `<5` remain suppressed. This population includes children who arrived in Québec. Source URLs and licences are in [the configuration](web/config.json).

- [Manitoba Vital Statistics](https://vitalstats.gov.mb.ca/annual_report.html) supplies the top ten from the 2016 and 2020 annual reports. The later report takes precedence for overlapping years. Its spellings are preserved. The 2021 report combines boys and girls for 2020, so it falls outside these separate series. Contains information from the Manitoba government, licensed under the [OpenMB Information and Data Use Licence](https://www.gov.mb.ca/legal/copyright.html).
- [Newfoundland and Labrador Vital Statistics](https://opendata.gov.nl.ca/public/opendata/page/?id=445&page-id=datasetdetails) publishes a consolidated workbook with annual sheets from 2003 through 2020. Search an individual spelling to see every matching position and the full published group. Contains information licensed under the [Open Government Licence – Newfoundland and Labrador](https://opendata.gov.nl.ca/public/opendata/page/?page-id=licence).

A peak uses the highest observed count. More than one year can tie. Provincial rank uses competition ranking within the same year and sex. When a provincial name and year has conflicting counts, both values are displayed and excluded from peaks; all derived ranks for that cohort are omitted. Nova Scotia’s Peter record in 1960 is an example. Search ignores case and offers accent-insensitive suggestions. The published series retain their original distinctions. The browser loads only a list of spellings and the selected name’s data shard. Filtering runs in the browser. A shared search URL contains the chosen name, region and sex.

## Expand or customize

The two rank archives are fixed historical editions. To update them, edit `rankings` in `web/config.json`, install the workbook reader below and Poppler’s `pdftotext`, then run `python3 scripts/rankings.py`. For a new format add a parser and tests. Review the dates, sex headers, positions, spelling groups and coverage notes. Commit the reviewed `web/rankings.json` and matching configuration after testing. Each archive has its own check date. The monthly count refresh, count totals and freshness probe exclude rank-only entries. Git history preserves earlier captures.

Edit `web/config.json` to change the default name, sex, region, source URLs, related links or saved results. To add a permanent result, append a `pages` entry such as `{"slug":"sarah-in-ontario","title":"Sarah in Ontario birth records","name":"Sarah","area":"ontario","sex":"F"}`. Additional source formats must be added in `scripts/refresh.py`. Source year ranges are derived from published records on every refresh.

## Refresh, test and publish

Install the Alberta workbook reader with `python3 -m pip install -r scripts/collector-requirements.txt`. The collector downloads its configured public source files, validates them and swaps the staged snapshot into `web/data`. Collect locally with `python3 scripts/refresh.py`; set `COOLCODE_SOURCE_CACHE` to a directory holding the raw filenames in the configuration to reproduce an earlier edition.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server --directory dist 8000
```

For UI checks, install `tests/browser-requirements.txt`, install Playwright Chromium, then run `python3 tests/browser_smoke.py`. Optionally set `CHROMIUM_PATH` to an installed Chromium executable.

Enable Pages with **GitHub Actions**. Main-branch pushes validate the checked-in snapshot and publish `dist/`. Scheduled and manual runs of **Browser tool · Check and publish** collect sources, test the new data, save them with the GitHub Actions bot and publish. The scheduled workflow and its guard are the only allowlisted jobs in this repo. The hub watchdog observes `data/index.json` at `checked_at`. No API key is required.
