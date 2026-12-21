# Nalla Neram v1.15.0 release audit

**Recommendation — Hold the next rollout.** Removing a family member can erase the user's own saved birth details. The Star & Thithi finder can also describe one interval as two occurrences. Resolve those defects and the annual festival date ambiguity before distributing this build more widely.

Reviewed local `main` at `65bc41d` (tag `v1.15.0`) against `v1.14.6` (`581fd11`) and [the UX release plan](UX_RELEASE_PLAN.md). Scope covers Android and web. The review excludes iOS, family birthday reminders and recently used tools. Uncommitted promotional materials are assessed separately. No store rollout or remote tag was verified.

## Findings to resolve first

### 1. Blocker · Deleting Amma can erase Me, even after Undo

**Reproduced in the browser and in an isolated store test.** In Settings → Birth details, save Ashwini and Mesha for Me. Add Amma as the only named member with the same star and Rasi. With Amma active, delete her and confirm. Me now shows None. Undo restores Amma while Me stays empty. Reloading preserves the loss. The same failure occurs with matching star-only details.

In `src/core/store/profileSlice.ts:211–230`, removing the last active member clears the independent personal record when its values equal the active values. Two people can legitimately have identical details. The undo path at lines 185–200 restores only the named record.

**Fix and retest.** Preserve the personal record by identity. When no named member remains, read the independently saved personal record or use empty values if absent. Handle ambiguous legacy copies during migration. Cover matching, different, partial and absent personal records, inactive deletion, undo and restart. Verify both the displayed selection and persisted values. This prevents future loss. Existing erased details cannot be inferred reliably.

### 2. High · One Rohini interval appears as two occurrences

**Reproduced in English on web.** Choose Chennai → Tamil Date & Star Finder → Star Day → 2026 → Aavani → Rohini. The result says the star occurs twice. Both 3 and 4 September say “Until 11:04 PM”. The calculated transition from Krittika is about 12:30 AM on **4 September** and Rohini ends at 11:04 PM on **4 September**, local time. The 3 September sunrise day extends into 4 September. Its result can be mistaken for a civil-day deadline a day early.

`src/core/astro/anniversary.ts:91–94,115–118` collects overlaps with sunrise days. `src/features/anniversary/screens/TamilDateFinderScreen.tsx:78,218–223,254` explains multiple rows as repeated occurrences and omits the end date from the time label. The example note can also keep naming the initial defaults after edits.

**Fix and retest.** Group matches by actual interval, or explicitly identify two sunrise days overlapping one interval. Give the start and end civil dates in both the result and share text. Distinguish this case from two genuinely separate occurrences. Test both Star and Thithi, a midnight boundary, a saved profile and changed example inputs in both languages.

### 3. High · Two annual Vinayagar Chaturthi pooja dates without an explanation

The daily calculation and upcoming festival list both emit these consecutive annual Madhyahna Vinayagar Pooja windows. All times are local.

| City | First result | Second result |
| --- | --- | --- |
| Sydney | 14 Sep 2026, 11:37 AM–1:02 PM | 15 Sep 2026, 10:39 AM–12:14 PM |
| Chennai | 28 Aug 2033, 10:55 AM–1:24 PM | 29 Aug 2033, 10:55 AM–12:27 PM |

Across the 30 city-years checked, these were the two dual results. The rule evaluates midday overlap for each date independently. Both overlaps can be real. The scan alone cannot decide which observance date a family should use. See `src/features/nalla-neram/festivalTimings.ts:80–88,292–319,550–574`. The annual uniqueness check in `__tests__/festival-timings.test.tsx:153–188` omits this ID, which also serves monthly observances.

**Fix and retest.** Verify the intended Thirukanitha convention for two qualifying days. Apply a reviewed date-selection rule consistently, or group the two options under one annual festival with an explanation. Keep monthly Chaturthi distinct. Cover both examples and check agreement across special days, search, day details, reminders and calendar export. Avoid applying a blanket first-date rule.

## Other reproducible issues

### 4. Medium · Cancelling a Rasi conflict can leave the next save unusable

Save Me as Krittika / Mesha. In Rasi Palan choose Mithuna → Save Rashi for… → Save. Cancel the conflict warning. Now choose Rishabha, which is compatible with Krittika, and reopen Save Rashi for…. The preview drops Krittika and the only action is Cancel until the destination is reselected. Cancelling itself did not erase the saved values.

The mounted sheet retains confirmation state across close and reopen. See `src/core/components/SaveForSheet.tsx:45–49,112–124,229–260` and `src/features/rasi-palan/screens/RasiPalanScreen.tsx:281–286`. Reset the draft, target, new name and confirmation on dismissal and initialise each new request. Bind confirmation to the person and proposed change. Test retry after Cancel and Back from both Rasi Palan and Birth Star.

### 5. Medium · Fixed 6–6 timings disagree before sunrise

In London on 21 Dec 2026 at 6:30 AM, select the fixed calendar basis. Home shows the active 6:15–7:15 AM slot. Full-day details list the slot but omit the live status. Sunrise is 8:03 AM. `statusAt` in `src/features/nalla-neram/logic.ts:127–137` exits before sunrise even in fixed mode. Home uses a separate path in `src/core/screens/HomeScreen.tsx:87–102`. The live card in `src/features/nalla-neram/screens/NallaNeramScreen.tsx:267–295` depends on the missing status.

Use the selected basis for the live day boundaries and share the same priority logic across screens. Retest 6:30 AM and the 7:45 AM Rahu period. In sunrise mode the displayed 8:23–9:02 AM interval behaved correctly before, during and at the end, including separate favourable Horai and the switch to Rahu. Replace the conditional checks in `__tests__/ux-release-v115.test.tsx:105–123` with explicit expected states so a missing status fails the test.

### 6. Medium · Web reminder actions lead to a dead end

In Nalla Naal → All, tap Pradosham on 21 Dec 2026 or the header reminder action. Both open an unavailable mobile-only checklist with only Close. The separate Viratha Naatkal flow successfully downloaded a Pradosham calendar event for 5:47–8:11 PM in Chennai.

Reuse that calendar action for web observance chips and replace or hide the unavailable header action. See `src/features/nalla-naal/screens/NallaNaalScreen.tsx:166–174,472–475,541–548,866–883`.

**Related usability improvement.** In Chennai the 28 Oct 2027 Deepavali result offers Ganga Snanam at 4:25–5:13 AM, a morning window at 10:24–11:23 AM and Lakshmi Pooja on 29 Oct at 5:43–7:06 PM. Add to calendar selects only the first slot in `src/features/nalla-neram/screens/NallaNeramScreen.tsx:324–350`. Let the user choose one ritual and preview its actual date, city and timezone before export. Check the next-day date in shared text too.

### 7. Medium · Dark mode contrast and accessibility

- White text on the dark theme's selected orange background (`#F97316`) yields approximately 2.80:1 contrast. The selected marriage controls were visible in the 320-pixel senior layout. Use a contrasting foreground token for selected controls and retest the shared buttons and tabs. See `src/core/theme.ts:85` and `src/core/components/ui.tsx:141,337–373`.
- At 320 pixels the measured web boxes included 40 × 40 profile Edit, 31-high star chips with four units of extra hit area per side, 38 × 38 pins and 36 × 52 calendar dates. These measurements do not establish the native hit area. Increase undersized hit areas without overlap and test adjacent edges. The standard observance chips measured 44 high.
- Repeated “Pin” labels omit the tool name. Ordinary calendar dates can announce only a number. Supply the tool and action, or full date, verdict and relevant observance for each mode. Keep Holidays free of auspiciousness labels. See `src/core/screens/AllToolsScreen.tsx`, `src/core/screens/ProfileScreen.tsx:357` and `src/features/nalla-naal/screens/NallaNaalScreen.tsx:730–747`.
- The first verdict fits at 320 × 640 with two people. Holidays is offscreen in the horizontal choices without a clear cue. The contextual guide opens the relevant section but can leave it below the viewport. Scroll the selected section into view and restore focus on Back.

### 8. Medium · Common searches fail

“Deepavali” finds dated results while “Diwali” returns none. City search does not match “Madras” to Chennai. Add aliases to the date index and city picker and cover other locally used names such as Trichy, Bangalore and Pondicherry. Keep aliases independent of the current display language. See `src/core/screens/SearchScreen.tsx:56–75` and `src/core/components/PlacePicker.tsx:52–62`.

## Android, saved data and release materials

### 9. Review before packaging · Unexpected microphone permission

A clean Android prebuild generated `android.permission.RECORD_AUDIO` in `android/app/src/main/AndroidManifest.xml:11`. The image picker configuration in `app.json:25–32` does not opt out of the default permission in `node_modules/expo-image-picker/plugin/src/withImagePicker.ts:66–75`. The observed plan picker requests images only. A permission declaration alone does not demonstrate recording.

If unused, disable the image picker's microphone permission or block it in the app configuration. Inspect the **merged release manifest** and test picking a plan image on Android. The generated application also enables backup. Check what device backup includes before making absolute local-only storage promises. Review `public/privacy.html:65–94` for named people, saved comparisons, property images, widget snapshots, user-initiated calendar exports and morning and Vastu reminders.

### 10. Medium risk · A failed property-image copy can discard the working image

Code inspection of `src/features/vastu/screens/PlanScreen.tsx:84–95` shows that a failed copy silently falls back to the picker URI, then runs cleanup on the old image. An unshared durable copy could be removed even if the new URI is temporary. This failure was not forced on Android.

Keep the previous file and saved reference until the replacement has been copied and verified. Offer retry or reselect if a file is missing. Simulate failed copy, interrupted save, duplicate properties sharing a file, offline reopen, delete and reset. Check that the user's original remains intact.

### 11. Medium · Property comparisons need the same scope as reports

The score logic distinguishes empty, single, partial and complete coverage. The stacked property summaries in `src/features/vastu/screens/ReportScreen.tsx:245–270` show scores, key-room fractions and missing names. Multi-room entries still need the total rooms assessed and an explicit provisional label when incomplete. Reuse the coverage wording from Report and PDF. Verify that removing a key room updates every summary.

### 12. Widget text and expiry need a final pass

The latest change supplies a unique request ID for repeated widget taps. The generated widget clears expired timings, but replaces the date with a sync prompt. Its Tamil picker description promises Yamagandam while the row displays Karinaal or stays blank. See `plugins/withAndroidWidget.js:47,269,277–283`. Preserve a trustworthy city-local date when possible and match the description to the displayed fields. Repeated taps, cold launch, reboot and offline rollover still require device verification.

### 13. Store materials show an older Home screen

| Material inspected | Observation |
| --- | --- |
| Tagged public reel | 45 seconds, 1080 × 1920, 30 fps. The opening omits the current Search and All tools controls. The audio peak was about −91 dB, effectively silent. |
| Local public and store reels | Matching 55-second files, 1080 × 1920, 30 fps. Peak about −7.7 dB. New date-finder and ritual scenes are present, but the opening still shows the older Home layout. |
| Local store images | Eight untracked screenshots. Recapture Home, Nalla Naal and marriage screens first. The inspected set was Tamil. A separate current English set was not verified. |

Capture from the corrected build in each language. Show the current Home, calendar filters, save destinations, favourites and widget where relevant. Check the poster, HTML, downloaded MP4 and store images together. The working promotional changes are outside the reviewed tag. This review did not change those files or inspect a live Play listing.

## Coverage against all 22 plan items

“Sample passed” means the indicated flow worked in the reviewed sample. “Partial” includes an outstanding issue or a device-dependent check. Numbers refer to the findings above.

| ID | Result | Evidence or remaining work |
| --- | --- | --- |
| F1 Family independence | Blocked | Add, switch and upgrade worked. Equal-value deletion loses Me, item 1. |
| F2 Save destinations | Partial | Explicit targets and preservation of the active person are present. Cancel and retry fails, item 4. |
| F3 Shared timings | Partial | London sunrise boundaries passed. Fixed mode and widget need follow-up, items 5 and 12. |
| F4 Rasi dates | Sample passed | Yesterday and tomorrow around 21 Dec 2026 used selected-date wording. Check city changes across midnight on device. |
| F5 Tamil marriage tabs | Sample passed | Tamil and English layouts sampled at 320, 360, 390 and 768 logical pixels with normal and senior text. No original clipped-tab failure seen. Check contrast, item 7. |
| F6 Vastu coverage | Partial | Coverage tests pass. Comparison wording needs item 11. |
| U1 Home and first use | Partial | Skip persisted and shortcuts worked. The prompt also appeared after upgrade. Let a completed choice dismiss it and simplify “independently by ID” in user copy. |
| U2 City selection | Partial | Manual selection remained usable without detection. London as birthplace left Chennai on Home. Aliases need item 8. |
| U3 Nalla Naal | Partial | Compact filters, separate holiday styling, caution markers, guide links and first verdict are present. Check discoverability and spoken grid details, item 7. |
| U4 Festivals and fasting | Partial | Working calendar export from fasting days. Annual results and web reminder entry points need items 3 and 6. |
| U5 Wedding planning | Sample passed | Chennai 21 Dec 2026 grouped 19 exclusions under one summary and offered the next date. Cancel and retry worked for a six-month web search. |
| U6 Vastu tools | Sample passed | Guide and Plan were available without a sensor. Checklist and Manaiyadi logic have automated coverage. Physical compass behaviour remains open. |
| U7 Finders and reading | Partial | Finder issue in item 2. Reader and recitation entry reachable. Label Tamil verse and audio explicitly in English and standardise Rasi / Rashi. |
| U8 Settings and web | Sample passed | Clean version showed 1.15.0. Escape dismissed reset and returned focus. Confirmed reset worked with disposable data. |
| N1 Android widget | Partial | Generated integration inspected. See item 12 and device checklist. |
| N2 Favourites | Sample passed | Pin persisted after reload and opened Manaiyadi directly. Improve button names, item 7. |
| N3 Calendar | Partial | Web wedding and observance exports checked. Vastu 26 Jan 2027 preview and download showed 10:41–11:17 AM. See item 6. Android editor remains open. |
| N4 Search | Partial | Tamil and English tool queries worked. Deepam opened 11 Dec 2027 in Chennai. Missing aliases in item 8. |
| N5 Senior mode | Partial | Enlarged layout persisted on restart. Pradosham and Karthigai targets measured 44 high in the senior sample. See item 7. |
| N6 Saved comparisons | Sample passed | Reopened comparison preserved roles when continuing to wedding planning. Retest with duplicate labels and a calculation-version change. |
| N7 Saved properties | Partial | Named Rental property reopened in Compare. Duplication and web image selection exercised. See items 10 and 11. |
| N8 Dark mode | Partial | Dark and senior preferences persisted together. Selected controls need item 7. |

## Verification record

- **Repository checks passed.** Lint, TypeScript and all **263 tests in 24 suites** passed on the tagged code. The suite includes astronomical fixtures, 729 ordered star pairs, 1,296 variants, 108 naming sounds, Vastu and bilingual checks. The extra personal-record assertion in item 1 failed outside that suite. The additional audit probes ran in temporary copies and are not committed regression tests.
- **Exports passed.** Clean web export, Android JavaScript bundle and Android prebuild succeeded. Widget module registration was present. There was no Android SDK or connected Android device available for a signed build or physical testing.
- **Storage and navigation.** A same-origin browser upgrade from 1.14.6 retained English and Amma's Ashwini / Mesha details. A separate migration probe exercised saved settings, a family member and a plan. Loaded calendar and guide navigation worked offline, including Back. A fresh offline app launch and interrupted native writes remain unverified.
- **Festival scan.** From 1 Jan 2026 through 31 Dec 2035, 3,652 dates in each of Chennai, London and Sydney yielded **10,956 city-days**. All 1,537 emitted ritual slots had finite, positive durations (512, 509 and 516 respectively). A separate annual check found item 3. These are internal consistency checks. They do not certify completeness or agreement with an independent Thirukanitha Panchangam.
- **Wedding scan.** From 1 Jan 2027, 183 days per city with Bharani / Mesha as bride and Ashwini / Mesha as groom yielded **9,512 windows** including exclusions (3,166 Chennai, 3,203 London and 3,143 Sydney). No inverted or overlapping windows appeared in this sample. This was a six-month check with one couple.
- **Local browser performance.** Four fresh contexts per version on the same machine gave median time to the Home tile of 139.5 ms on 1.14.6 and 145.5 ms on 1.15.0. Nalla Naal click to date took 89 ms and 92 ms respectively. A warm query took about 6 ms and one six-month search after cancellation took 227 ms. The small samples cannot establish a meaningful slowdown or predict physical Android performance.

## Retest before rollout

1. Add regression cases for findings 1–6. Repeat the deletion case on both a fresh install and an upgraded profile. Verify the saved personal record after restart and Undo.
2. Confirm the festival convention and recheck both consecutive-day examples across every entry point. Verify the civil-day wording in Tamil and English results, shares and calendar previews.
3. Build the signed Android candidate. Inspect the merged permissions and backup configuration. App and package versions read 1.15.0 and the configured Android version code is 31, up from 30. Verify the actual artifact and next available Play code because the Gradle workflow and remote EAS versioning can differ.
4. On a lower-end Android phone, record the model, Android version and build. Exercise upgrade, offline restart, denied permissions, failed image replacement, widget refresh and rollover, notification delivery, calendar save and cancel, compass, speech, PDF sharing, TalkBack, scrolling and six-month search cancellation. Verify reset removes app-owned state without removing exported calendar entries.
5. Refresh the affected bilingual release materials, re-run the automated checks on the corrected commit and review the exact build intended for rollout.
