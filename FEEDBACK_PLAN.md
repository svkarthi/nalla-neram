# Nalla Neram feedback plan · 18 December 2026

Nine Tamil WhatsApp voice notes and two follow-up WhatsApp messages were reviewed. Five feature requests emerged (four from the voice notes and one from the messages). The short clips at 16:21:27 and 16:26:01 provide context and agreement. The 16:30:17 note asks for dependable calculations across the features.

## 1. Personalised wedding dates · local implementation, awaiting validation

The 16:19:21 and 16:27:39 notes describe two ways to start. A family may already have a date or may want to search ahead for dates that suit both people.

- In Thirumana Porutham → Muhurtham, reuse the selected stars and Rasis in Basic mode. Detailed mode accepts both local birth dates, times and places. Keep these entries in memory only.
- Offer this month, next month, six months, custom dates and a single date. Show local daylight windows, cautions and separate reasons for the bride and groom. Keep excluded dates accessible.
- For a date-first entry, open the planner from both Nalla Naal → முகூர்த்தம் (Muhurtham tab) and Nalla Naal → Marriage with the date and city filled in. Let someone selecting a public wedding date see the star and Rasi combinations that pass for each time window. Ask for both profiles before describing a window as suitable for a couple.
- The speaker mentioned Horai tentatively. Show it as context if requested. Do not use it as a veto without a confirmed convention.

### Validation before release

Compare the Bharani bride and Moolam groom example against independently reviewed Tamil Thirukanitha dates and times for the same venue. The recording gives no expected dates. Include a day with a mid-morning change, a one-person veto, an empty month, a split Rasi star, foreign time zones and birth times near Lagna boundaries. Check both languages and a six-month search on a low-end Android device.

Document which rules are conventions. Current defaults use Lahiri, whole-sign houses, mean nodes, Jupiter within 11° and Venus within 10° (8° retrograde) of the Sun, and the local civil date of global eclipse peaks. Occupied 7th or 8th houses exclude a detailed window. Sun, Mars and Saturn aspects to the ascendant or 7th give cautions. Confirm these choices, the weekday Durmuhurtham table and the marriage star list with a practitioner before publishing.

## 2. Matching-star lookup · implemented locally

The 16:23:59 note describes the printed table families use before they have two complete horoscopes.

- In Porutham, add a “Find matching stars” action after selecting one person. Preserve bride-to-groom direction. For each of 27 stars enumerate valid Rasis using rashisForNakshatra. Use the existing evaluatePorutham breakdown for each combination.
- Group results by existing verdict and flag Rajju and Vedhai. For stars spanning two Rasis show both outcomes when they differ. Selecting a row should fill the second person and open the ten checks, then allow a Muhurtham search.
- Compare all 729 ordered star pairs and their valid Rasi variants against a reviewed reference table. If the printed convention differs, label the method and document differences. The example in the recording is illustrative and does not establish a fixed shortlist.

## 3. Manaiyadi Sasthiram · implemented locally

The 16:21:37 and 16:21:50 notes ask how many feet to allow for rooms. Put this in Vastu → Guide and link it from Room Detail. Keep the existing compass and direction score independent.

- First obtain a reviewed Tamil Manaiyadi table and record its edition, measurement basis, units, treatment of fractions and applicable rooms. Distinguish individual internal wall lengths from perimeter or area formulas.
- Enter length and width in feet and inches. Show separate assessments under the selected convention and nearest listed alternatives. Explain unmapped values without rounding into an approved size.
- Test exact boundaries, fractional feet, invalid inches, unsupported dimensions and a sample for each room. Present this as traditional guidance, with structural decisions left to the building professional.

## 4. Vastu dates for Bhoomi Pooja · implemented locally

The 16:30:31 note asks for construction-start dates inside Vastu. Keep this separate from Griha Pravesam.

- Add “Vastu days” under Guide with location, upcoming dates and a year view. Show Tamil and Gregorian dates and the local ritual window when verified.
- Confirm the chosen Vastu Purusha waking-day table and sunrise offsets against a Tamil Thirukanitha reference. Record whether the listed time is a waking period or the narrower pooja interval. Reuse Tamil date conversion, local sunrise and existing interval helpers.
- Verify a complete year against a second calendar, including Tamil month boundaries and multiple cities. Explain calendar differences and ask families to confirm the traditional time locally.
- Optional Android and iOS reminders use the selected city and timing method for each date. Choose the same local time on the previous day, one hour before the displayed Bhoomi Pooja start, or both. Manage saved reminders from Vastu Days. Changing the view leaves existing bookings intact.

## 5. Janma Nakshatra naming sounds and traditional associations · implemented locally

The WhatsApp messages at 16:33 and 16:36 ask which sound a name should begin with and which colour and Navaratna are traditionally associated with each birth star.

- In Birth Star Finder, show “பெயரின் முதல் எழுத்து” directly below the calculated Nakshatra and Pada. Highlight the starting syllable for the calculated Pada in Tamil and provide its English transliteration. Let families expand the row to compare all four Padas.
- Keep the naming syllable visible. Place the other details in an expandable “நட்சத்திர விவரங்கள்” section, collapsed by default.
  - Traditional colour (நிறம்) and gemstone (நவரத்தினம்)
  - Ruling planet (நட்சத்திர அதிபதி / கிரகம்) and Ganam (கணம்)
  - Presiding deity (அதிதேவதை)
  - Sacred tree (நட்சத்திர மரம் / விருட்சம்)
  - Associated animal (நட்சத்திர மிருகம்)
  - Associated flower (நட்சத்திர மலர்)
- Pair a colour swatch with a text label. Keep these associations separate from the daily Rasi Palan colour. Describe the gemstone as a cultural association without advising anyone to buy or wear it.
- Verify the 27 stars and 108 Pada mappings against a Tamil naming reference. Before implementation, record and verify the source and convention for each association across all 27 stars, including whether the stone is derived from the star's ruling planet. Omit unverified associations.
- Check every Pada mapping, Tamil spelling, transliteration and screen-reader label. Test a birth time just before and after a Pada change and confirm the highlighted sound updates with the calculation.

## Implementation references and checks

- **Wedding dates.** Nalla Naal carries the selected city and date into Date Overview. This view shows general windows and eligible birth-star and Rasi combinations with cautions. Basic and Detailed still require both profiles. The Bharani–Moolam case has automated exclusion checks. An independently reviewed personalised timing and a physical Android six-month search remain release checks.
- **Matching stars.** The app evaluates all 1,296 valid ordered Rasi combinations. For the 27th star counted inclusively from the bride, Dina now requires the same Rasi, following [Kannan Panchangam, page 109](https://kannanpanchangam.com/wp-content/uploads/2024/05/%E0%AE%95%E0%AF%81%E0%AE%B0%E0%AF%8B%E0%AE%A4%E0%AE%BF-%E0%AE%B5%E0%AE%B0%E0%AF%81%E0%AE%9F-%E0%AE%95%E0%AE%A3%E0%AF%8D%E0%AE%A3%E0%AE%A9%E0%AF%8D-%E0%AE%AA%E0%AE%9E%E0%AF%8D%E0%AE%9A%E0%AE%BE%E0%AE%99%E0%AF%8D%E0%AE%95%E0%AE%AE%E0%AF%8D-%E0%AE%86%E0%AE%99%E0%AF%8D%E0%AE%95%E0%AE%BF%E0%AE%B2%E0%AE%AE%E0%AF%8D.pdf#page=109). Across 729 ordered star pairs, 253 scores using the first listed Rasi agree with the [NewKerala chart](https://www.newkerala.com/astrology/horoscope/porutham/ta/). Another 83 agree with a different valid Rasi combination. The remaining 393 differ under every valid pairing. Both languages name the method. Users must select the Rasi for a split star. The chart publishes one score per star pair under its own convention, so the lookup identifies the method as the app’s 10 Porutham and provides its full breakdown.
- **Manaiyadi.** [Vetri Tamil Calendar](https://vetricalendar.com/tools/manaiyadi-saasthiram) supplies favourable sizes from 6 to 100 whole feet and their traditional interpretations. [AstroVed](https://www.astroved.com/articles//manaiyadi-sastram-in-tamil) also describes evaluating a room’s sides separately. The app measures interior sides and uses exact entries. Fractional sizes remain unmapped with neighbouring exact sizes shown.
- **Vastu days.** The [Maalaimalar waking-day convention](https://www.maalaimalar.com/spirituality/worship/method-of-selecting-days-for-bhumi-puja-705018) defines the 90-minute waking period and the final 36-minute ritual interval. Local sunrise is the default. It shifts the table relative to a 06:00 sunrise. Fixed clock reproduces the listed local times. Both options label the two intervals separately. The eight 2027 Chennai dates match [Namma Calendar’s Thirukanitha dates](https://nammacalendar.com/pdf/thirukanitha-tamil-calendar-2027.pdf). [Suba Jathagam](https://subajathagam.in/ta/vastu/vastu-naal.html) lists Aavani 6 one civil day later. The app follows its Thirukanitha conversion. Reminders follow the user’s selected convention. Practitioner confirmation remains open.
- **Birth-star details.** [Sankh’s Tamil naming table](https://sankh.app/ta/baby-names-by-nakshatra/) provides the Tamil forms for all 108 Padas. [Drik Panchang’s Swar table](https://www.drikpanchang.com/swar-siddhanta/nakshatra/nakshatra-pada-swar-siddhanta.html) provides a comparison for transliteration. Some regional spellings differ. The [Kannan Panchangam](https://kannanpanchangam.com/wp-content/uploads/2024/05/%E0%AE%95%E0%AF%81%E0%AE%B0%E0%AF%8B%E0%AE%A4%E0%AE%BF-%E0%AE%B5%E0%AE%B0%E0%AF%81%E0%AE%9F-%E0%AE%95%E0%AE%A3%E0%AF%8D%E0%AE%A3%E0%AE%A9%E0%AF%8D-%E0%AE%AA%E0%AE%9E%E0%AF%8D%E0%AE%9A%E0%AE%BE%E0%AE%99%E0%AF%8D%E0%AE%95%E0%AE%AE%E0%AF%8D-%E0%AE%86%E0%AE%99%E0%AF%8D%E0%AE%95%E0%AE%BF%E0%AE%B2%E0%AE%AE%E0%AF%8D.pdf#page=119) supplies the deity convention. The app uses [AstroVed’s colours and trees](https://www.astroved.com/tamil/blog/27-natchatira-plants-colors/), [Maalaimalar’s flowers](https://www.maalaimalar.com/devotional/worship/flowers-for-27-nakshatras-630034), the app’s Porutham Ganam and Yoni conventions, and the Vimshottari ruling planet’s [traditional Navaratna association](https://www.p-g-a.org/fundamentals/the-9-gems/index.html).

## Local regression checks · 18 December 2026

- The Marriage cards, Good filter, Muhurtham filter, calendar and shared summaries use the public planner verdict. A saved personal profile does not alter the public result. The historical morning calculation is still compared separately to the printed 2026 list.
- All 365 Chennai dates for 2027 agreed across the calendar and public planner. There were 56 clear dates, 36 caution-only dates and 273 excluded dates. On 8 February all 19 windows are excluded for Yoga.
- Among 1,296 ordered profiles, 470 cannot clear every personal check under the current allowed wedding stars. For Bharani / Mesha and Moolam / Dhanus, 19 Chennai dates in 2027 require caution and the rest are excluded. The planner explains this constraint and keeps both people's vetoes.
- Tamil and English mobile-width web checks covered preserving the selected couple, date and venue, keeping drafts in memory through tab changes, the six-month search, birth-time transitions and pasted measurement errors. The same internal wall table is used in every room context. The online Manaiyadi list was checked on 18 December 2026. No edition number was established.
- Compared with [Swiss Ephemeris](https://www.astro.com/swisseph/swephprg.htm) using Lahiri and the Moshier backend. Star, Pada, Lagna and tested planetary signs agreed at 09:00 local on every 2027 date across Chennai, London and Sydney. Star and Pada agreed on 3,287 additional Chennai mornings sampled across 1985–2025. At 09:00 on 9 January 1995 in Chennai the result is Revathi 4. At 09:01 it is Ashwini 1. A two-minute caution around Pada and Lagna changes prompts a birth-time check. Both forms reject skipped local times and request an explicit choice for repeated times.
- Sunrise calculations on the eight Vastu dates in each of the three cities agreed within a minute of the independent sunrise calculation. This checks the astronomical baseline. Practitioner review of the ritual offsets, personalised wedding windows, native screen-reader checks, and low-end Android performance are still open.

## Follow-up review · 18 December 2026

- [Reference data](__tests__/fixtures/feedback-references.json) and [comparison tests](__tests__/feedback.test.ts) cover the 729 published scores, all 1,296 valid Rasi variants, all 108 Tamil syllables, the app’s chosen English readings and the 56 favourable room sizes. The published chart uses groom rows and bride columns. Agreement counts describe two methods and are not an endorsement of either one.
- English readings follow the Tamil spelling consistently. For example, டா is Daa, தா is Thaa and பா is Paa. Tamil spelling can combine distinct Sanskrit sounds. This is a readable app convention. Independent language review remains open.
- The naming row expands directly and the selected Pada has a spoken label. The colour name remains available to screen readers while the decorative swatch is hidden. The gemstone note explicitly describes a cultural association.
- Marriage and Muhurtham views calculate and cache the selected month on demand. Other purposes no longer calculate or display wedding badges. Caution-only dates have calendar markers. A new date or venue entry resets both partners. Changing tabs within that visit retains the drafts.
- The independent 2027 fixture uses Swiss Ephemeris with Lahiri solar longitude at local sunset for Chennai, London and Sydney. Each entry contains twelve month starts as Gregorian month, day and zero-based Tamil month, followed by the eight Vastu dates as Gregorian month and day. This verifies conversion independently of the app. A second published multi-city ritual calendar, an identified print edition of Manaiyadi, practitioner review, physical Android and native screen-reader checks remain outstanding. Vastu reminders are opt-in. Verify notification delivery on physical devices before release.

## Delivery order

Validate the local wedding planner first. Build star lookup next because it reuses the same inputs. Add naming sounds once the table is verified, followed by the expandable birth-star details as each reference is confirmed. Gather the two Vastu references in parallel and ship each feature only after its examples agree. Keep both Vastu tools inside Guide to avoid adding more bottom tabs. No release, commit or push until requested.
