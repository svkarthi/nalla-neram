# Nalla Neram · One-release UX implementation plan

**Proposed release v1.15.0** · Baseline v1.14.6 (`581fd11`) · Planning only

Ship the six priority fixes, the walkthrough’s usability improvements and eight additions together. The stages below are internal checkpoints for one release candidate. No intermediate store releases. Recheck the version and next unused build numbers at packaging.

**Excluded** — Family birthday reminders and recently used tools. Keep existing star and Thithi date lookup, fasting reminders, morning summaries and Vastu reminders. Do not collect activity history or create automatic birthday events.

**Design commitments** — Keep the maroon and cream identity, Tamil-first experience, offline calculations and existing traditional rules. Preserve the instant daily answer. Avoid adding a row of buttons for every new feature. All new labels, errors, accessible names, exports and confirmations need Tamil and English versions.

## 1. Delivery order and dependencies

| Stage | Work | Exit condition |
| --- | --- | --- |
| A · Baseline and feasibility | Reproduce F1–F6 with fixed dates and test profiles. Inventory saved data, routes, theme usage and build configuration. Prototype native widget updates and one calendar event on each mobile platform. | Tests expose the original failures. Verify signing, extension support, calendar handoff and navigation before committing to UI details. |
| B · Shared foundations | Versioned storage upgrade, explicit profile editing, common timing status, theme and text sizing, accessible confirmations and route destinations. | Upgrade tests pass. Rendering light mode at default size still matches the existing app. |
| C · Core journeys | Complete F1–F6 and U1–U8 below. Apply appearance changes as each screen is touched. | All six reproduction cases pass in both languages. |
| D · New capabilities | Finish N1–N8. Build search and favourites on the same destination list, widgets on shared timing data, saved items on the upgraded store. | Each feature works end to end in the integrated app. |
| E · Release candidate | Run the matrix below, fix regressions, update privacy wording, help, store screenshots and promo materials where affected. | One verified candidate, one version bump and release notes. No push, tag or publication as part of planning. |

Treat failed device prototypes as scheduling risks to resolve early. Do not silently omit a feature or split the release. Keep each change independently testable.

## 2. Six priority fixes

### F1 · Prevent family records from overwriting one another

- In Settings → Birth details, separate **Switch**, **Add member** and **Edit [name]**. Add opens an empty form. Edit copies the chosen member into a draft. Name presets change only the draft name.
- Apply name, star and Rasi together by stable member ID on Save. Cancel, Back and a discarded draft must leave saved records and the active selection unchanged. Retain support for an unnamed personal profile and partially filled details. Never combine incompatible star and Rasi choices silently.
- Confirm removal by name and offer Undo. Removing the last member must not leave the deleted values as the unnamed profile. Recalculate personalised views and pending summaries only after a committed change.
- **Pass** — Save Amma as Ashwini / Mesha and Child as Rohini / Rishabha. Switch, restart, edit, cancel, delete and undo. Both records remain independent. Preserve existing records as found during migration. Previously overwritten information cannot be reconstructed automatically.

### F2 · Make every profile destination explicit

- Birth Star Finder → **Save for…** lists Me, named members and Add member. Show old and new star/Rasi before replacing existing values. Keep calculating separate from saving.
- Rasi Palan’s Set as my Rashi uses the same destination picker. Handle a conflicting stored star before saving. Porutham imports are read-only and identify the person and role. Saving to someone else must not silently switch the active person.
- **Pass** — With Child active, calculate a relative’s details. Cancel, then save for a new member. Child stays unchanged. Check an explicit update to an existing member and the no-profile path.

### F3 · Reconcile Home, daily timings and widget

- Use one city-local date and timing basis across Home, Nalla Neram, timeline, shares, morning summary and widget. The primary active/next message uses the displayed Nalla Neram slots. Show favourable Horai separately with its own name and end time. Retain avoid-period priority and distinguish tomorrow’s next slot.
- Explain that a daily restriction such as Karinaal and a favourable clock interval are different checks. Avoid a generic green recommendation that overrides a warning. Preserve the underlying calculations.
- **Pass** — Replay London on 21 Dec 2026 before 08:23, at 08:30 and around 08:42 and 09:02 local time. The 08:23–09:02 morning slot and any overlapping Horai remain distinguishable. Test Chennai, fixed 6–6, sunrise mode, midnight, no remaining slot and daylight-saving changes.

### F4 · Correct Rasi Palan date wording

- Bind hero, Moon transit, Chandrashtamam, footer and any shared text to the selected date. Use “Today” only for the selected city’s current date. Label the reset action “Back to today”. Show the selected member alongside the reading.
- **Pass** — Move from 21 to 22 Dec 2026, then yesterday and back to today. Change city across midnight. Check every date-dependent string in both languages.

### F5 · Fix narrow Tamil marriage tabs

- Try **பொருத்தம் / நட்சத்திரம் / முகூர்த்தம்** with full descriptions and accessible names. At large type allow a stacked or horizontally scrollable selector with a visible next choice. Keep the selected item in view. Apply to the second row of wedding modes as well.
- **Pass** — At 320, 360 and 390 logical pixels, no clipped labels, isolated final Tamil letters or overlapping targets. Check all modes at enlarged text sizes.

### F6 · Show assessment coverage in Vastu

- Empty plan shows a route to Plan. One room leads with its individual verdict and “1 room assessed”. Multiple rooms show the count, key rooms remaining and a provisional score until all key rooms are present. Derive key rooms from the existing room weights. Always describe the scope, even after the key rooms are complete.
- Render the same coverage in Report, saved-property comparisons and PDF. Retain existing scoring weights. Keep optional unplaced rooms distinct from negative findings.
- **Pass** — An ideal north living room alone cannot be presented as an excellent whole property. Compare empty, single, partial and complete plans and remove a key room again.

## 3. Decluttering and usability

| ID and journey | Implementation | Acceptance test |
| --- | --- | --- |
| U1 · Home and first use | Offer a skippable inline தமிழ் / English and city choice without blocking today’s times. Preserve returning users’ settings. Show the active person when relevant, a compact All tools link, search and optional favourites. Keep the daily card first. | A first-time visitor can switch language, confirm city and reach Birth Star without guessing the Settings icon. No repeated prompt after skip. |
| U2 · City selection | Search Tamil and English city names and aliases, show selected local time and timezone, label nearest-city estimates. Distinguish current, birth and wedding locations. | Deny location access, select London manually, then use Chennai as birthplace without changing Home. |
| U3 · Nalla Naal | Keep month and list/calendar toggle visible. Combine purpose and filters in a compact expandable row showing active choices. Use a single person switcher. Preserve Earlier dates and Today. Add a non-colour verdict cue, selected-day text and spoken date, verdict and observance. | At 320 × 640 with two profiles, show a complete first-day verdict at normal size. Verify greyscale, focus order and consistent list/grid results including caution dates. |
| U4 · Festivals and fasting | Link relevant observances to the matching ritual window and full day. Label reminder recurrence and permission status. Replace repeated unavailable web reminder actions with a calendar option. | Date, city, ritual time and share preview agree. Existing reminder preferences survive upgrade. |
| U5 · Wedding planning | For excluded days lead with “No suitable window”, common reasons and next eligible date within the chosen search range. If none, offer to change range. For mixed days show suitable, then caution, then collapsed exclusions. Keep all intervals and reasons. Preserve roles when continuing from compatibility. | Chennai 21 Dec 2026 shows one summary with all 19 intervals still available. Test swap, Basic, Detailed, Date overview, no results and cancelled long searches. |
| U6 · Vastu tools | Offer Guide and Start a plan when no sensor exists. Suggest Settings only for permissions. Checklist starts unanswered with Yes / No / Unsure and reviewed count. Delay verdict until answered and include unknowns in shares. Recheck entrance answers after facing changes. Move the 59 ft exception to relevant results or guidelines. | Reach the entrance finder without a sensor. Blank differs from six negative answers. Verify 27 ft floor versus wall height and both 59 ft Yoga pairs. |
| U7 · Finders and reading | Label example Star/Thithi defaults or require selection. Display the inputs and explain multiple matching dates. Use consistent English Rasi terminology. Keep Padhigams identifiable in the library, label verse/audio language and preserve reading controls and position. | Empty and saved profiles produce clearly identified results. Return to the same hymn verse with enlarged text. |
| U8 · Settings and web | Investigate the observed web version 1.10.0 against the 1.14.6 baseline using a clean export. Use working, accessible confirmations on browser and mobile for reset, removal, clearing plans and switching grids. | Displayed version matches the artifact. Confirm and cancel using disposable test data only. Keyboard navigation, focus return and dismissal work. |

### U3 · Calendar and date-card acceptance tests

Run each check in Tamil and English, in both list and calendar views where applicable.

1. **Mode-specific legends.** Use Good / Fair / Avoid for general day ratings, Government / Bank labels and distinct symbols for Holidays, observance symbols for Viratham, and Suitable / Caution for Muhurtham. Keep ordinary dates neutral in Holidays. Check a government holiday, a bank holiday and a date with both categories. Switch modes on the same date and verify that colours, legend, details and spoken labels change together. No auspiciousness rating should appear or be announced in Holidays.
2. **Nakshatra transitions.** Label the star at sunrise and the star used for the morning verdict. When they differ, show the transition time and actual local assessment time, calculated one quarter of the way from sunrise to sunset. Use the existing calculation results. Check a date when Rohini changes to Mirugaseerisham before assessment and a date with no change. The heading, expanded Panchangam and share summary must agree on the basis of each value. Avoid repeating identical values.
3. **Specific empty results.** Name the active purpose or filter. For example, “No more suitable marriage dates this month” / “இந்த மாதத்தில் இனி திருமணத்திற்கு ஏற்ற நாட்கள் இல்லை”. Distinguish a month with no matches from one with only earlier matches. Test both states, offer Earlier dates only when useful, and let users move to the next month without losing the filter.
4. **Compact filters.** At 320, 360 and 390 logical pixels, verify that the collapsed control shows the active choices and avoids a third row containing only Holidays. All five filters must remain reachable at enlarged text sizes. Check that changing views preserves the active filter and that dates remain easy to reach.
5. **Explain the verdict.** Add “Why this result?” / “இந்த முடிவு ஏன்?” beside the verdict in an expanded date card. Open the relevant calculation guide section directly. Keep the existing end-of-list link. Verify that Back restores the month, filter, profile, expanded date, scroll position and focus.

### U4 · Observance reminder acceptance test

Give each actionable observance chip a touch area of at least 44 × 44 logical units in both standard and senior-friendly modes. Keep the visible chip compact. Verify the actual touch area on adjacent Pournami and Pradosham controls, including wrapped rows and enlarged text. Tapping near each edge must open only that observance’s reminder, without toggling the parent card or triggering a neighbour.

## 4. Eight additions

### N1 · Home screen widgets

Upgrade the existing Android widget in `plugins/withAndroidWidget.js`. It currently uses fixed weekday tables and the device date. Add an iOS widget through the project’s generated native configuration. Web keeps the equivalent Home card.

- Generate dated offline snapshots from the shared timing logic for the selected city, language and basis. Include city, date, morning/evening times and Rahu Kalam. Keep family details off the widget.
- Refresh on relevant preference changes, app resume and scheduled day changes. Cache upcoming days for offline rollover. If data expires show the date and a refresh action instead of stale times labelled today. Tapping opens that day.
- **Pass** — Check real Android and iOS devices after reboot, overnight rollover, city/language change, offline use, different widget sizes and cold launch. Compare with F3.

### N2 · Favourite tools

Offer Pin, Unpin and Reorder from All tools. Proposed default is no pins, with up to four explicit shortcuts. Use stable destination IDs, avoid duplicate Home tiles and retain access to every tool. Verify persistence, reset and navigation directly to Manaiyadi and Muhurtham.

### N3 · Add to calendar

Support a single festival or observance, chosen wedding window and Vastu pooja. Preview title, local date, city, timezone and start/end before opening the device calendar editor. Provide an offline calendar file on web and as fallback. Keep all-day events date-based. Avoid adding profile or birth details. No background calendar sync.

Check cancellation, denied access, duplicate taps, different device and venue zones, overnight intervals and daylight-saving boundaries. Verify a saved event in a test calendar. Do not claim success after cancellation.

### N4 · Global search

Use an offline bilingual index for tools, festival occurrences and traditional terms. Include Tamil spelling variants and common Roman spellings. Group by Tools, Dates and Guide. Open the requested section or dated result with the selected city. Provide clear and no-result states. Exclude saved people, private plans and query history.

Verify மனையடி / Manaiyadi, முகூர்த்தம் / Muhurtham and festival aliases. Test year boundaries, Back to results and performance on a lower-end phone.

### N5 · Senior-friendly mode

Add an optional Settings → Appearance switch with preview. Increase text, spacing and touch areas, simplify secondary controls and allow one-column layouts. Respect larger operating-system text even with the switch off. Preserve every function. Test date/time pickers, Tamil labels, modal scrolling, TalkBack, VoiceOver and large text together with dark mode.

**Contextual information buttons in both modes.** Give the shared information button a translated topic-specific accessible name. For example, use “Information about special days” / “சிறப்பு நாட்கள் பற்றிய தகவல்” and “Information about Chandrashtamam” / “சந்திராஷ்டமம் பற்றிய தகவல்”. Verify with TalkBack and VoiceOver in both languages that users can distinguish the buttons before activating them, hear the corresponding explanation and return focus to the originating button on dismissal. Include the U4 touch-area checks with senior-friendly mode on and off.

### N6 · Saved wedding comparisons

Add explicit Save comparison, name, reopen, rename and delete inside Porutham. Store local labels, ordered star/Rasi inputs and calculation version. Recompute on reopen and flag version changes. Keep full birth dates, times and birthplaces out of saved comparisons by default. Test swapped roles, duplicate names, restart, deletion and opening without changing family profiles.

### N7 · Saved Vastu properties

Add named properties with create, switch, duplicate, rename, delete and side-by-side comparison. Preserve grid, rotation, placements, facing, checklist and optional plan image per property. Migrate the current plan once without altering its layout. Keep images in durable app-owned storage when supported, handle missing images and never delete the original photo. Warn before discarding edits.

Test two independent properties, different grid modes, shared image copies, offline reopen, reset and PDF output. Compare key-room coverage alongside scores.

### N8 · Dark mode

Offer Light, Dark and System. Preserve the existing light appearance on upgrade. Replace static colours with theme-aware equivalents across headers, sheets, charts, calendar, compass, status indicators and reader. Keep exported documents legible independently of screen theme. Test immediate switching, restart, system changes, strong contrast and visible focus in both languages.

## 5. Engineering boundaries and release checks

- **State** — Start with `src/core/store/index.ts`, `profileSlice.ts`, `settingsSlice.ts` and `src/features/vastu/store/planSlice.ts`. Migrate persisted version 1 safely. Preserve profiles, reminder choices, compass settings, reading progress and the current plan. Test repeated migration, missing fields and invalid IDs. Include new records, cached widget data and app-owned files in reset. Never erase user calendar entries.
- **UI and routing** — Start with `src/core/theme.ts`, shared UI components, `src/features/registry.ts` and existing navigation. The checkout uses a stack navigator while project guidance requires Expo Router for new navigation. Resolve entry points and back behaviour in Stage A before adding search or widget destinations. Preserve existing links and route parameters.
- **Timing** — Reuse `src/features/nalla-neram/logic.ts`, `upcoming.ts` and the existing wedding and Vastu calculations. Freeze time in tests. Keep raw interval and scoring regression fixtures separate from display tests.
- **Native builds** — Verify the installed Expo SDK and matching documentation before implementation. Use config plugins and development builds for native changes. Validate the existing Android build workflow, iOS signing and web export. Do not hand-edit generated native directories.
- **Privacy** — Local, opt-in saves. No account, cloud upload or automatic history. Review storage, calendar handoff and deletion copy. Show what will be included before sharing.

### Final acceptance checklist

- [ ] Pass lint, typecheck, full automated suite, bilingual key checks, migration tests, clean web export and release builds. Run existing multi-year calculation checks and investigate any unexplained differences.
- [ ] Fresh installation and upgrade from 1.14.6, offline restart, empty and populated profiles, denied permissions, interrupted saves, missing files, confirmed reset and cancelled reset in isolated test installations.
- [ ] Tamil and English, 320/360/390 widths and tablet, light/dark, default and enlarged text. Inspect high-risk combinations together. Check keyboard, TalkBack and VoiceOver.
- [ ] Physical lower-end Android and iPhone checks for calendar, widget rollover, sensor fallback, notifications, speech, PDF sharing and a six-month wedding search. Record device, build, observations and evidence.
- [ ] Compare baseline and candidate startup, calendar scrolling, search response and long-search cancellation. No lost records, stale timing claims, hidden controls or unresponsive flows.
- [ ] Verify store and in-app version agreement. Refresh affected screenshots and promo assets separately in Tamil and English. Document remaining limitations and obtain release approval before publishing.
