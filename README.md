# Name Waves

[Play the baby name quiz](https://coolcode.ca/namewaves/#race=iceland&view=play), search Canada and seven provinces or [compare Canada with Iceland in 2021](https://coolcode.ca/namewaves/?view=iceland). [Open Name Waves](https://coolcode.ca/namewaves/) · [Saved name histories](https://coolcode.ca/namewaves/results/)

<!-- coolcode:guide -->
Pick one of three baby names to reveal the 2021 rankings for Canada and Iceland. Follow the line between spellings or tap another name to compare its counts. Play eight puzzles, share the current round or type your own name to compare both lists.
Choose 100 years apart. Ontario’s female series lists 46 registrations for Rosie in 1924 and 46 in 2024. Tap Earlier to see another match, then go forward to 1925 and 2025. Try a different spelling or choose Surprise me. A missing count leaves the comparison blank.
Look up Jeffrey in Nova Scotia’s male series or enter another first name. Move the year slider or tap the chart to read a year and jump to its table row. Count bars scale to the highest published count. In a ranking archive the bar shows the best position for that spelling, with first place tallest. Grey marks preserve years without a plotted value. The annual table shows counts, tied ranks and gaps. A gap can mean a suppressed count or a name outside that year’s published list. Cross-region summaries compare each region’s own published peak. Canadian totals include the provinces. Québec counts children eligible for family benefits, including arrivals from outside the province.
Choose Manitoba to browse its 2005–2019 top tens or Newfoundland and Labrador for its 2003–2020 top 100. Try Jackson and select a year to explore other names. A position belongs to the full spelling group. These historical lists provide ranks only. A missing entry means the name was outside the published list and cannot be treated as zero.
Choose Canada & Iceland to compare babies born in 2021. Oliver in Canada and Óliver in Iceland both ranked ninth in the male lists. Search either spelling, pick a shared name at random or browse each country’s list. Move the slider to follow the Canadian name through other years. The Icelandic comparison stays in 2021. Canadian records omit accents. Icelandic ties and spelling groups stay together.
Try Luna in the Canadian female series and select 2020. The link to Pet Name Waves opens the matching Toronto licence rankings. When the selected year has no pet listing, the link shows the latest listed year instead.
<!-- /coolcode:guide -->

## Look up one name

[Name Waves](https://coolcode.ca/namewaves/) opens with Jeffrey’s peak in Nova Scotia. Replace the first name and press Enter or choose **Find**. Region and sex at birth stay visible and changing either reruns the lookup. When a count is missing in this series, a link may offer the published peak for the other series without changing your choice.

Open **Compare two names** to add a second spelling or try a pair. Shared comparisons reopen those controls. The illustrated quiz, the Canada and Iceland comparison and the Ontario calendars have their own links just below the banner.

Each [saved history](https://coolcode.ca/namewaves/results/) shows the peak or best listed position, series and coverage above the table. Highlighted rows include ties. Open **What the numbers cover** for the publication limits. The table, source and links also work without JavaScript.

## Baby name quiz

[Guess the name](https://coolcode.ca/namewaves/#race=iceland&view=play) or [open the two lists side by side](https://coolcode.ca/namewaves/#race=iceland&view=answer). In 2021, Oliver ranked ninth among baby boys in Canada and Óliver ranked ninth in Iceland. The published counts were 1,326 and 25. Each line shows a spelling match. The three names are in rank order on each side. Read the actual position labels to compare gaps. A range represents an Icelandic tie. The game uses only unambiguous, single-spelling matches. The full browser still includes grouped spellings, tied positions and names published by just one country.

Selecting a name in the chart switches the counts and the link to the original comparison. **Copy result** keeps that choice. **Copy puzzle** shares a fresh question. The eight rounds use the existing Canadian and Icelandic data described below. The game sends no guesses to a server and retains no score. **Compare** puts the submitted name and sex into the CoolCode lookup address.

## Ontario, 100 years apart

[Turn the calendars back one year](https://coolcode.ca/namewaves/?view=century&name=Rosie&sex=F&year=1924). In Ontario’s female series, Rosie appears 46 times in both 1924 and 2024. In 1923 and 2023 the count was 29 each. [Advance to 1925 and 2025](https://coolcode.ca/namewaves/?view=century&name=Rosie&sex=F&year=1925) and the counts diverge, 32 and 46. Each year on the calendar links to the full history. The controls move both dates together. Try [Martin](https://coolcode.ca/namewaves/?view=century&name=Martin&sex=M&year=1919), [Cora](https://coolcode.ca/namewaves/?view=century&name=Cora&sex=F&year=1925) or your own name.

The files through 2025 contain 3,887 pairs with two published counts exactly a century apart. Of these, 71 match, including 39 in the female series and 32 in the male series. Only Rosie in the female series matched twice in a row. Each spelling can appear in multiple pairs. We trim spaces, ignore case and keep different spellings separate. Female coverage starts in 1913 and male coverage in 1917. Early years contain very few published entries. Ontario suppresses counts under five. A missing value cannot establish a zero or a match.

Use **Check both counts and ranks** to open the Ontario file for your selection. In the female CSV, filter Name/Nom to ROSIE after trimming spaces, then read Frequency/Fréquence by Year/Année. In 1924, 127 spellings had higher counts, placing Rosie at rank 128. In 2024, 272 spellings had higher counts, putting Rosie at rank 273. Ties share a rank. Equal counts can represent different ranks and different shares of births.

## Compare two names

Open **Compare two names**, enter both spellings, choose a region and sex at birth, and select **Compare**. Try [Liam and Noah across Canada in 2007](https://coolcode.ca/namewaves/?name=Liam&compare=Noah&area=canada&sex=M&year=2007) or [Emma and Olivia in Manitoba](https://coolcode.ca/namewaves/?name=Emma&compare=Olivia&area=manitoba&sex=F). The two charts share a scale. For historical rankings, the tallest bar represents first place. Each spelling uses its best listed position for the year, including any shared spelling group.

The comparison counts a lead or tie only for years with a published value for each name. Choose the widest or closest gap again to cycle through equally close years. The annual table and CSV retain every year in the series, including gaps. CSV rows record the spelling, region, sex, year, available values, notes and source link. The cross-region summaries and Pet Name Waves link follow the first name.

The lookup runs in the browser. CoolCode serves a spelling list for the initial you type and a data file containing each selected name. The build splits the existing spelling index by initial in `dist/data/initials/`, keeping accent variants together. The original full index remains at `data/names.json`. Searches appear in the address bar. Opening or sharing a result URL sends its name, optional comparison, region, sex and any selected year to CoolCode. The CSV is generated in your browser.

An optional year in a name link selects a published point, with the peak as the fallback. The Toronto comparison reads Pet Name Waves’ public names.json once per page. Only the published spelling, the displayed pet year and rank mode travel in the link. Birth counts and licence counts have different populations. If the index is unavailable, the birth history still works.

## Sources and interpretation

- [Statistics Canada, Table 17-10-0147-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710014701) supplies national frequency and rank by sex at birth from 1991. The source removes accents, suppresses small frequencies and imputes some small Québec counts. See the table’s notes and [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence).
- [Nova Scotia Top Twenty Baby Names](https://data.novascotia.ca/Population-and-Demographics/NS-Top-Twenty-Baby-Names-1920-Current/emf8-vmuy) covers 1920 onward and reports its top twenty names for each sex. The version 3 export is checked for both lists in every year. A shorter series is held for review. [Nova Scotia Open Government Licence](https://novascotia.ca/opendata/licence.asp).
- [Ontario female](https://data.ontario.ca/dataset/ontario-top-baby-names-female) and [male](https://data.ontario.ca/dataset/ontario-top-baby-names-male) series publish counts of five or more. Their first published years differ. [Open Government Licence – Ontario](https://www.ontario.ca/page/open-government-licence-ontario).

- BC Vital Statistics publishes counts of five or more in its historical boys’ and girls’ files. Alberta publishes counts down to one in its two workbooks. Alberta ranks come from the workbook.
- Retraite Québec publishes the names of children eligible for family benefits. Annual values marked `<5` remain suppressed. This population includes children who arrived in Québec. Source URLs and licences are in [the configuration](web/config.json).

- [Manitoba Vital Statistics](https://vitalstats.gov.mb.ca/annual_report.html) supplies the top ten from the 2016 and 2020 annual reports. The later report takes precedence for overlapping years. Its spellings are preserved. The 2021 report combines boys and girls for 2020, so it falls outside these separate series. Contains information from the Manitoba government, licensed under the [OpenMB Information and Data Use Licence](https://www.gov.mb.ca/legal/copyright.html).
- [Newfoundland and Labrador Vital Statistics](https://opendata.gov.nl.ca/public/opendata/page/?id=445&page-id=datasetdetails) publishes a consolidated workbook with annual sheets from 2003 through 2020. Search an individual spelling to see every matching position and the full published group. Contains information licensed under the [Open Government Licence – Newfoundland and Labrador](https://opendata.gov.nl.ca/public/opendata/page/?page-id=licence).

A peak uses the highest observed count. More than one year can tie. Provincial rank uses competition ranking within the same year and sex. When a provincial name and year has conflicting counts, both values are displayed and excluded from peaks; all derived ranks for that cohort are omitted. Nova Scotia’s Peter record in 1960 is an example. Search ignores case and offers accent-insensitive suggestions. The published series retain their original distinctions. The Canadian history lookup loads a list of spellings and the selected name’s data shard. Filtering runs in the browser. A shared search URL contains the chosen name, region and sex.

### Canada and Iceland

[Statistics Iceland](https://statice.is/statistics/population/births-and-deaths/names/) publishes [male names MAN11103](https://px.hagstofa.is/pxen/pxweb/en/Ibuar/Ibuar__Faeddirdanir__Nofn__x_nofneldra/MAN11103.px/) and [female names MAN11113](https://px.hagstofa.is/pxen/pxweb/en/Ibuar/Ibuar__Faeddirdanir__Nofn__x_nofneldra/MAN11113.px/) for babies born in 2021, as recorded on July 1, 2022. The data are [open](https://statice.is/publications/open-data-access/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). CoolCode extracted the counts and matched the spellings. Newer resident and age-group tables describe a different population.

For each sex, POST to the public PxWeb endpoint in `web/config.json` with all values of `Rank` and `Unit`, using `json-stat2`. Use the number, preserve the tied position range, and read the parenthetical position as the 2020 rank. On the Canadian side, filter table 17-10-0147-01 to Canada, the selected sex and 2021. Keep its published Frequency and Rank. For the [Oliver example](https://coolcode.ca/namewaves/?view=iceland&name=Oliver&sex=M), OLIVER has 1,326 Canadian registrations and Óliver has 25 in Iceland. Both ranked ninth. A slash-separated Icelandic entry has one group rank and count. A Canadian spelling can match that group, but its count is never added to another spelling. CoolCode matches after removing accent marks and ignoring case, retains the original labels, and leaves missing matches blank. The 2021 comparison file is built locally from the Canadian capture. Visitors’ searches stay in their browser, and shared URLs include the chosen name and sex.

## Expand or customize

Add rounds to `iceland.races` in `web/config.json` as `[slug, sex, target, position, name1, name2, name3]`. Use a new stable slug, M or F and a target of `ca`, `is` or `both`. Choose a single numbered position. The build looks up the original rows, checks there is just one qualifying name and refuses ambiguous spellings or overlapping ranks within a list. Keep the original slugs for bookmarked puzzles. Rebuild with `python3 scripts/build.py`, check the results, then use the existing publication steps. No new collector or schedule is required.

For the calendars, edit `century.default` or append to `century.examples` in `web/config.json`. For example, try `{"name":"Mary","sex":"F","year":1913}`. Specify the earlier year and verify the spelling and year in the appropriate [Ontario female](https://data.ontario.ca/dataset/ontario-top-baby-names-female) or [male](https://data.ontario.ca/dataset/ontario-top-baby-names-male) file. Run the checks, build and browser smoke test below before publishing. The offline build regenerates `data/century.json` from the Ontario histories for all names, with one entry for each exact match. The normal monthly refresh includes both Ontario sources and rejects a shorter year range, a missing year or a published count below five.

Ontario’s December 21, 2026 edition added 3,507 rows for 2025 without changing earlier observations. The Ontario-only check on December 26 UTC is recorded in `web/data/index.json` under `checked_by_source.ontario`. The combined check on December 16 UTC stays in `checked_at` for the hub probe. The next successful combined refresh supplies a new shared date. Git history retains the earlier capture.

Edit the top-level `examples` array in `web/config.json` to change the suggested pairs. Each item uses `name`, `compare`, `area` (a configured source or ranking ID) and `sex` (`M` or `F`). Test the completed query against the local snapshot. DM Sans, Fraunces and IBM Plex Mono are served locally with their Open Font Licences in `web/fonts/`.

The existing monthly refresh checks Iceland’s fixed 2021 edition alongside Canadian counts. The two Icelandic tables are validated as one pair. If either is unavailable, the job logs a warning and retains both previously checked lists with their original date. The Canadian count probe stays separate. The comparison is also reproducible offline with `MAN11103.px.data.json` and `MAN11113.px.data.json` in the source cache. To recheck just the Icelandic edition, run `python3 scripts/iceland.py` and verify `web/data/iceland.json`. Change `iceland.default`, `examples` or `pageSize` in `web/config.json` for presets and navigation. To introduce another birth year, verify comparable tables, preserve the existing edition, and update the year labels, parser, tests and source notes before publishing.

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
