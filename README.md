# Federal Competitions

[Search GC Jobs records](https://coolcode.ca/federalcompetitions/) or [browse federal job levels](https://coolcode.ca/federalcompetitions/classifications/). The browser compares application volume and initial filtering across Public Service Commission advertisement files. Search by reference, process, job level or title in English or French.

## Try a posting

<!-- coolcode:guide -->
The opening IT-02 advertisement received 412 applications and 169 passed the initial filter. Pin it and choose another posting to compare the counts. The files do not show who interviewed or got hired.
<!-- /coolcode:guide -->

[Open that RCMP example](https://coolcode.ca/federalcompetitions/?ad=2025-2313136) or [try AS-02](https://coolcode.ca/federalcompetitions/?class=AS-02). You can also open a recurring inventory, switch fiscal files and see why adding the years together could double count applications. Searches run locally. A share link identifies a dated public advertisement.

## Coverage and interpretation

The [Public Service Commission dataset](https://open.canada.ca/data/en/dataset/e61c8587-2cc9-4775-b34e-f1041ad00410) is available under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). See the [PSC definitions](https://www.canada.ca/en/public-service-commission/services/publications/advertisements-public-service.html).

This edition contains 4,442 file entries for 2024–25, 2,723 for 2025–26 and 2,429 for the partial 2026–27 file dated November 10, 2026. An entry belongs to one file. An inventory can recur in several. The source may be revised. A historical status cannot establish that a position is still open.

The tool retains the two published total counts. An asterisk stays withheld, a blank stays unavailable and neither becomes zero. No subgroup counts are included. The median uses published submission counts for closed or archived regular advertisements with one classification, the same audience and the same fiscal file. It includes the selected ad when its count is available. At least three reported totals are needed. For the opening example, the two middle totals of 12 are 148 and 161, giving 154.5. Differences in location, duration and eligibility can still matter. These figures cannot estimate hiring odds.

## Expand or customize

Review the direct resources, partial flags and dates in `data/editions.json`. Run `python3 scripts/import_ads.py` or use `--input /path/to/csv-directory` with the original filenames. Review row counts, digest changes, suppression, available pay links and the default example before committing the compressed release. Update the visible coverage, tests and tool manifest together. There is no scheduled download.

`scripts/levels.py` builds search pages for levels with at least 12 disclosed submission counts and one qualifying comparison. Adjust `minimumDirectory` and `minPeers` with care. The normal build uses the checked-in snapshot with no network fetch.

## Test and publish

Run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py` with Playwright Chromium installed. Serve the generated directory under `/federalcompetitions/` for a local preview. GitHub Pages publishes the tested build from main.
