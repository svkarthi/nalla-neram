# Nalla Neram v1.15.0 implementation review

**Recommendation — Hold the release.** Five areas have release blockers, twelve are partially implemented and five have their core functionality in place.

This review covers the local working tree based on `0dcd70e`, including uncommitted and untracked files. The IDs below correspond to the [UX release plan](UX_RELEASE_PLAN.md). Results reflect the reviewed snapshot. Line numbers may move as fixes land.

## Verification results

| Check | Result |
| --- | --- |
| Automated tests | 260 passed across 24 suites |
| Existing 2026–2035 festival regression tests | Passed as part of the suite |
| TypeScript and clean web export | Passed |
| Lint | Failed in two files |
| Browser walkthrough | Sampled Tamil and English at 320 × 640 and 390 × 844 |
| Physical Android and iOS | Pending |

The test suite passed despite the browser failures below. “Core works” means the main path has supporting code, tests or observed results. It does not certify every acceptance test.

## Release blockers

### N1 · Widgets

Android `withAndroidWidget.js` 200–232 still uses device date and fixed weekday arrays. `widgetSnapshot.ts` saves to AsyncStorage. `withIosWidget.js` writes Swift only, without an embedded extension target or a matching App Group writer. Finish both integrations and test a selected city different from the device timezone.

### N3 · Calendar export

`calendarEvent.ts` 80–87 calls the installed package’s throwing legacy method. The catch returns error before sharing. The mobile editor is missing. Web download and native sharing cannot confirm a saved calendar entry. Festival and wedding actions exist, but regular observances and Vastu need integration.

### N4 · Search

`SearchScreen.tsx` 162 opens Nalla Neram without passing the selected date. Deepam showed 11 Dec 2027 in Chennai and opened 21 Dec 2026. Pass the city-local date and test Back. The festival index is also rebuilt on each query change with a hardcoded sunrise basis.

### N7 · Saved properties

`planSlice.ts` 186–200 copies the source image URI. `PlanScreen.tsx` 43–47, 98 and 172 delete the file when replacing or removing it. A duplicate can lose its plan image. Use separate files or delete only after the last reference is gone. Test property deletion and reset cleanup.

### N8 · Dark mode

Birth Star shows dark red text on dark cards. Plan shows near-white rotation text on a cream background. `theme.ts` 119 still exports a fixed light palette used by many screens. Complete the conversion and test System mode with `app.json` still set to light.

## Partial implementations

### F2 · Save destination

Birth Star and Rasi Palan have explicit destinations and conflict handling. Porutham still says Use my profile for either partner without naming the active family member. See `PoruthamScreen.tsx` 124–133.

### F3 · Daily timings

The primary banner distinguishes Horai. `DaylightTimeline.tsx` 44 still mixes favourable Hora intervals with morning and evening under Good. Android still uses different tables. The London test at ux-release-v115.`test.tsx` 100–118 only checks the expected result if the status is already good. Assert the exact status and boundaries.

### U1 · Home

Setup can be skipped. Search, tools and active member are visible. The setup panel says Language and city but contains only language and Skip. The city picker is separately located in the hero.

### U2 · City picker

Bilingual name search and local clocks are present. `PlacePicker.tsx` 150 fails lint. Use a shared clock updated while open and test aliases and permission denial.

### U3 · Calendar

At 320 × 640 with two profiles, five filters still occupy three rows and the first verdict is below the fold. No sunrise versus assessment-time explanation. Holidays has a custom legend but one colour takes priority for dual holidays and the cells lack spoken category names. Muhurtham still gets the general grade legend. Earlier-only holidays and fasts can get a generic purpose message. Why this result is present. See `NallaNaalScreen.tsx` 384, 594–605, 616–705, 749–760.

### U4 · Observances

The reminder chips have a 44-unit minimum. Web still routes users into the native reminders flow. Verify adjacent touch areas, recurrence wording and event handoff.

### U5 · Wedding results

Chennai on 21 Dec 2026 still expands 19 excluded windows. `WeddingPlanner.tsx` 120, 158–168 initializes exclusions open for the exact case that needs them collapsed and hides the toggle. Provide a summary with a drill-down and a next-date action.

### U6 · Vastu tools

Checklist now distinguishes unanswered items. Changing facing retains the previous entrance answer under the same ID, so a completed grade can remain stale. Clear that answer and persist the change. Compass still offers Open settings without a sensor. The Manaiyadi exception placement has not been revised.

### U7 · Finders and reader

Example defaults and reading changes are present. Verify saved-star and Thithi scenarios separately. Confirm that the example hint changes after manual input and check audio and return-to-verse on a phone.

### U8 · Web and settings

Clean export showed 1.15.0. Settings uses a confirmation dialog, but `PlanScreen.tsx` 107 and 120 still use an empty web Alert implementation for clearing and changing grids with placements.

### N2 · Favourites

Pin, unpin and reorder exist. `AllToolsScreen.tsx` offers pins for daily tools while `HomeScreen.tsx` 133–138 hides those pins. They consume the four-slot limit. Occasional tools can appear twice. Reconcile the pin list with Home.

### N5 · Senior mode

Shared controls support larger type and context-aware information labels. `InfoNote.tsx` caps its minimum at 44 even when senior mode requests 52. Verify actual hit areas, focus return and native screen-reader labels.

## Core functionality working

### F1 · Family editing

Separate member drafts and stable IDs are present. I saved Amma and Child with different stars, then reloaded and verified both. Automated tests cover independent updates and undo. Retest interrupted edits and actual upgrades on mobile.

### F4 · Rasi date

`RasiPalanScreen.tsx` now chooses date-aware labels for the header, Moon, Chandrashtamam, footer and sharing. Retest a city change across midnight.

### F5 · Tamil marriage tabs

The 320-pixel Tamil view now wraps by whole tab. Verify enlarged device text and the secondary modes.

### F6 · Property score

Scoring, Report and PDF now distinguish a single room and partial coverage. The new tests cover scoring. Verify exported PDF and multi-property wording on device.

### N6 · Saved matches

Save, rename, reopen, version flag and delete paths exist. Records hold ordered star and Rasi choices. Verify duplicate names and version changes through the UI.

## Seven additional calendar and accessibility checks

| Check | Finding |
| --- | --- |
| Holiday-specific styling | Partial. Verify dual holidays, icons and spoken categories. |
| Nakshatra transition explanation | Missing. Show the sunrise star, transition time and morning assessment time when values differ. |
| Filter-specific empty messages | Partial. Cover earlier-only observances and holidays. |
| Observance touch targets | A 44 × 44 minimum is in the code. Test the edges of adjacent controls on a phone. |
| Contextual information labels | Implemented in code. Verify announcements and focus return in both languages. |
| Compact filters | Missing. Holidays still occupies a third row by itself. |
| Why this result? | Link present. Verify the relevant guide section and return to the same expanded date. |

## Recommended repair and verification order

- [ ] Protect shared floor-plan images first. Test replacement and removal independently on two copies.
- [ ] Complete native widget and calendar integration. Test the selected city, overnight rollover, event cancellation and offline use.
- [ ] Fix festival date navigation and dark mode contrast. Reproduce the examples above on the corrected build.
- [ ] Complete the remaining calendar, wedding, Vastu and accessibility work against the release plan.
- [ ] Resolve the lint failures in `PlacePicker.tsx` and `calendarEvent.ts`. Add regression tests for the observed failures and rerun lint, TypeScript, the full suite and a clean export.
- [ ] Verify an upgrade from v1.14.6 with disposable test data. Check saved records, native sharing, reminders, compass fallback, TalkBack, VoiceOver and a six-month wedding search on a lower-end Android device.
