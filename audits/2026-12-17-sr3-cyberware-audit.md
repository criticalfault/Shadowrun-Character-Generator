# Audit: SR3 Cyberware tab (CyberwarePanel.js, essence.js, SR3/Cyberware.json) — 2026-12-17

Source material (page numbers are printed pages; in the M&M PDF, printed pages after p. 57 are one lower than the PDF page):
- Shadowrun, Third Edition (local PDF, text layer). Page numbers are the printed book pages.
- Man & Machine: Cyberware (local PDF, OCR'd 2026-12-17). Every M&M table value below was read off the page image, not the OCR text, because the OCR drops the decimal point in the Essence columns.

## Fixes applied on branch audit/sr3-cyberware (approved by Dean 2026-12-17)
- **Data:** every Part 2 correction is applied (135 entries in SR3/Cyberware.json), and the 6 missing M&M items are added. The script only touched entries citing sr3 or mm, so same-named entries from other books are unchanged.
- **E1 Grades at creation (SR3 only):** only Standard and Alpha are allowed until the character is finalized.
- **E2 Grade table:** beta availability is now +5 (`utils/cyberware.js`).
- **E3 Used cyberware:** now a checkbox that combines with any grade except delta, cost x .5. Old "used" items still load and display.
- **E4 Reaction (SR3 only):** muscle replacement and move-by-wire Quickness are left out of Reaction on the Attributes tab, with a note explaining why.
- **E6 Cyberears:** cyberears get the .5 Essence allowance. Old saves are recognized by name. The sheet now uses the same Essence calculation.
- **E7 Essence:** adding cyberware that would take Essence to 0 or below is blocked, in both editions (Dean's call).
- **E7 Availability:** new "Enforce Availability 8 at character creation" switch on the Identity tab, on by default (`Character.enforceAvailability`). For now it applies to the Cyberware tab (grade modifiers included); Gear will use it in the Gear pass. The rating-6 cap isn't enforced.
- **E8 Rounding:** grade-reduced Essence is rounded up, minimum .01.
- **E10 Cybereye limit:** the 1.2 Essence accessory cap is enforced. The one-laser/opticam/weapon-per-eye limit isn't (the app doesn't track which eye).
- **E11 Conflicts:** boosted vs wired reflexes/VCR, and move-by-wire vs other Reaction/Initiative cyberware and reflex triggers, are blocked.
- **E14 Mod parser:** reads multi-digit mods.

Not done (needs a design pass or Dean's decision):
- E5 and E12 (cyberlimbs as per-limb attributes, Body bonus rules, cyberlimb incompatibilities).
- E9 (grade matching between accessories and their device).
- E13 (bioware bonuses shown as natural).
- Everything under "Flagged for human review".
- Also found: the Sheet's attribute block computes base Reaction as (Quickness + Willpower) / 2. That's for the Sheet Display pass.

Tests: src/utils/cyberware.test.js (20 tests) and src/components/CyberwarePanel.test.js (4 render tests). The full suite passes (312 tests) and the production build is clean.

## Summary
- Rules engine: 14 findings (7 high, 5 medium, 2 low).
- Data: 645 SR3 and M&M entries checked (the 458 entries citing other books were not checked).
  - 63 confirmed data findings (cost, Essence, availability, street index, legality, labels). Many cover several ratings or a duplicate copy in another category.
  - 6 items in M&M that are missing from the app.
  - 8 entries flagged for human review (no clear book basis either way).
- Bioware data (SR3/Bioware.json) was not part of this pass.

---

## Part 1: Rules engine

### High

**E1. Grades offered at character creation.** The Grade radio buttons always offer Used, Standard, Alpha, Beta and Delta.
- SR3 p. 61: "Two grades are available to starting characters: Basic and Alpha."
- M&M p. 45: "Betaware is not available to starting characters." Deltaware "cannot be purchased"; a character who otherwise gets access has it installed as if it were betaware.
- Proposed: during creation, allow only Standard and Alpha (plus Used, see E3). Show Beta and Delta only after the character is finalized.

**E2. Betaware availability modifier is wrong.** `CyberwareGrades.beta.AvailabilityMod` is 3. M&M p. 45 (Cyberware Grades Table) gives beta +5 / ×1.5 time and delta +9 / ×3. Delta matches; beta should be +5. (The availability modifiers aren't shown or applied anywhere yet, so this only matters once they are.)

**E3. Used cyberware is a single grade.** The app's "used" grade is used basic only (Essence ×1, cost ×.5). M&M p. 45: used cyberware exists in every grade except delta, with Essence "by grade" and cost ×.5. Each used item also comes with 1D3 permanent Stress Points.
- Proposed: make "Used" a checkbox that combines with Standard, Alpha or Beta (cost ×.5 on top of the grade multiplier).

**E4. Muscle replacement and move-by-wire raise Reaction.** AttributesPanel computes Reaction as (Quickness + Intelligence) / 2, with cyber Quickness included, plus cyber Reaction.
- SR3 p. 301 (Muscle Replacement): add the rating to Strength and Quickness; "this change does not affect Reaction."
- M&M p. 30 (Move-by-Wire): "The Quickness bonus does not count when calculating the character's Reaction Attribute."
- Example: muscle replacement 4 currently adds +2 Reaction that the book doesn't give.
- Proposed: track Quickness that doesn't count for Reaction separately from Quickness that does.

**E5. Cyberlimb enhancements are added to the character's own attributes.** Cyberlimb "Quickness [n]" and "Str Enh [n]" entries carry `+nQCK` / `+nSTR` mods, so they add straight onto the character's Quickness and Strength (and through Quickness onto Reaction).
- M&M pp. 33–35: each cyberlimb has its own Strength and Quickness:
  - base Strength 4 for humans and elves, 6 for orks and dwarfs, 8 for trolls;
  - base Quickness 4;
  - enhancements are added to that limb only.
- For Combat Pool, Reaction and Initiative, use the average Quickness of all four limbs. Melee Strength uses the average of the four limbs or the lead limb.
- The book's example: the SR3 street samurai (two cyberarms at Quickness 4, natural Quickness 6) ends up with an average Quickness of 5, Reaction 5 (10).
- Limits (M&M pp. 33, 35):
  - a limb's Strength can be at most 2 × Body or Body + 4, whichever is lower;
  - its Quickness at most 2 × natural Quickness or Quickness + 4, whichever is lower;
  - adding a second kind of enhancement to the same limb costs +10%.
- Proposed: model cyberlimbs as limbs (location, Strength, Quickness) and derive the averaged attributes. This is the biggest change in the report and needs its own design pass.

**E6. Cybereyes and cyberears get no Essence-free capacity... except eyes.** SR3 p. 299: cyberears "accept additional adjustments costing up to .5 Essence without further Essence loss", exactly like cybereyes. `calcEssenceSpent` only discounts eye accessories, and only for the single `Replacement: true` entry ("Eyes, Cyber Replacement").
- The SR3 p. 61 example (cyberears with .48 Essence of mods, total Essence .24) can't be reproduced in the app.
- Proposed: add `Replacement: true` to "Ears Cyber Repl" and apply the same .5 allowance to EARS accessories.

**E7. No Essence or availability checks at creation.** `handleAddCyberware` adds anything, so Essence can go to 0 or below.
- SR3 p. 61: starting characters cannot have an Essence of 0.
- SR3 p. 60: no gear bought at creation can have a rating above 6 or an Availability above 8. Many cyberware items break this (wired reflexes 3 is 8/14 days, so it's allowed; move-by-wire 2 is 12/20 days, and the encephalon, tactical computer and deltaware all exceed it).
- Proposed: block adds that would take Essence to 0 or below, and warn (or block) on Availability > 8 or rating > 6 during creation.

### Medium

**E8. Grade Essence isn't rounded.** SR3 p. 297 and M&M p. 45 say to round the reduced Essence up. M&M adds that it can never drop below .01. The app multiplies without rounding (memory at .33 Essence as alphaware gives .264, which should be .27).

**E9. Grade matching isn't enforced.** Accessories to alpha, beta or delta cyberware must be the same grade, and so must all the parts of one system (for example, smartlink parts) (SR3 p. 297, M&M p. 45). Devices inside a cyberlimb or body compartment are the exception. The app lets you mix grades.

**E10. Cybereye accessory limit.** M&M p. 44: a pair of cybereyes can hold at most 1.2 Essence of accessories, and each eye can have at most one laser, opticam or weapon. This isn't enforced.

**E11. Cyberware conflicts aren't checked.** `bioware.js` checks bioware against cyberware, but nothing checks cyberware against cyberware:
- Boosted reflexes can't be combined with wired reflexes or a vehicle control rig (SR3 p. 300).
- Move-by-wire isn't compatible with any other Reaction or Initiative enhancer and can't take a reflex trigger (M&M p. 30).
- Bone lacing, dermal plating or sheath, muscle replacement and orthoskin aren't compatible with cyberlimbs. If they're installed on the remaining natural body, their cost and Essence drop by 10% per cyberlimb (5% per partial limb) (M&M p. 32).

**E12. Cyberlimb Body bonuses.** A pair of cyberarms gives +1 Body and a pair of cyberlegs +2 (SR3 p. 303). The pair entries carry this as `+1BOD` / `+2BOD`, but buying two single arms gives nothing. M&M p. 33 also cuts armor and Body bonuses from bone lacing, dermal plating and similar items by 1 with three replacements and by 2 with four, and removes them entirely above four. None of this is applied. `PCA`, `PCL` and `MUL` are unmapped mod codes and have no effect.

### Low

**E13. Bioware bonuses are shown as "Cybered Bonus".** M&M p. 77: attribute bonuses from bioware count as natural, unaugmented attributes. The panel adds bioware mods to `cyberAttributeBonuses`.

**E14. Mod parser only reads single digits.** `/([+-])(\d)([A-Z]\w+)/` would read "+10" as +1. No current SR3 cyberware entry has a two-digit mod, so nothing is wrong yet.

---

## Part 2: Data — confirmed errors (SR3/Cyberware.json)

The category is in brackets. Values were checked against the page image.

### Cost
| Item | App | Book | Source |
|---|---|---|---|
| Built in Program [3] [SENSEWARE] | 5,200¥ | 5,400¥ (27 Mp × 200¥; the app's other ratings use the same Mp sizes) | M&M p. 14 |
| Data Compactor [1] | 9,000¥ | 9,500¥ | M&M p. 22 |
| Data Compactor [3] | 28,000¥ | 28,500¥ | M&M p. 22 |
| Optiscan Link (Eye, Optiscan Link) | 3,000¥ | 2,500¥ | M&M p. 15 |
| Superflash (Eyes, L Superflash) | 1,000¥ | +500¥ | M&M p. 15 |
| Brightlight (Eyes, L BrightLight) | 1,200¥, .40 Ess | 2,200¥, .2 Ess (on top of Eye Light Systems) | M&M p. 15 |
| Flex Hands [HANDS] | "000" | 8,000¥ | M&M p. 29 |
| Remote Control ECCM [5] (RIGGER and CYBERLIMB MODS) | 210,000¥ | 175,000¥ (5 × 35,000¥) | M&M p. 25 |
| Remote Control ECCM [6] (both) | 280,000¥ | 210,000¥ (6 × 35,000¥) | M&M p. 25 |
| Tracking Mount | 24,000¥ | 25,000¥ | M&M p. 41 |
| Direct Neural Interface | 2,500¥ | 4,500¥ | SR3 p. 303, M&M p. 39 |
| Skillwires [7] MP 147 | 700,000¥ | 514,500¥ (147 × 7 × 500¥) | SR3 p. 302 |
| Skillwires [7] MP 294 | 1,400,000¥ | 1,029,000¥ | SR3 p. 302 |

### Essence
| Item | App | Book | Source |
|---|---|---|---|
| D. Sheath Ruthenium [1]/[2]/[3] | .70 / 1.40 / 2.10 | .9 / 1.6 / 2.3 (Ruthenium adds +.2) | M&M p. 28 |
| CyberSquirt(CYB) [CYBERWEAPONS] | .30 | .4 | M&M p. 43 |

### Availability
| Item | App | Book | Source |
|---|---|---|---|
| Induction Datajack [HEADWEAR] | 0/0 (Always) | 5/4 days (the MATRIX copy is correct) | M&M p. 21 |
| Invoked Memory Stim | 4/48 hours | 10/2 mo | M&M p. 21 |
| Internal GPS | 6/8 days | 5/6 days | M&M p. 17 |
| Eye, Tool Laser | 8/2 weeks | 8/1 wk | M&M p. 15 |
| Nanite Facilitator | 18/2 months | 10/1 mo | M&M p. 91 |
| Nanite Hive | 10/1 month | 18/2 mo (Facilitator and Hive are swapped) | M&M p. 91 |
| Smartlink (Int) and Smartlink [CYBERLIMBS] | 3/36 hours, SI 1 | 6/4 days, SI 1.5 (built-in smartgun link) | SR3 p. 303 |

### Street Index
| Item | App | Book | Source |
|---|---|---|---|
| Orientation System (both entries) | 2.5 | 1.5 | M&M p. 18 |
| Chipjack, Multi-slot 2/3/4 [HEADWEAR] | 1.0 | .9 (the MATRIX copies are correct) | M&M p. 22 |
| Smartlink Processor | 2.0 | 1.5 | M&M p. 33 |
| Smartlink Processor II | 1.5 | 2 | M&M p. 33 |
| Range Finder, Range Finder (SmrtLnk) | 1.0 | 1.5 | M&M p. 33 |
| Retract. Climbing Claws(CYB) [CYBERWEAPONS] | 1.0 | 1.5 | M&M p. 32 |
| CyGun Dartgun(CYB) (both) | 1.5 | 2 | M&M p. 41 |
| CyGun Taser [CYBERLIMB MODS] | 2.0 | 1.5 | M&M p. 43 |
| Integrity enhancement | 1.0 | 1.5 | M&M p. 39 |
| D. Sheath Ruthenium [1–3] | 1.5 | 1.75 (+.25) | M&M p. 28 |
| Simrig Base Cyber | 2 | 1 | SR3 p. 302 |
| Simrig FullX Cyber | 2 | 3 | SR3 p. 302 |
| SimLink Simrig [1–10] | 2 | 1.5 | SR3 p. 302 |
| Pair Kid Stealth Legs | 1 | 2 (also cited as sr3.303; it's M&M p. 39) | M&M p. 39 |

### Legality
| Item | App | Book | Source |
|---|---|---|---|
| Move-by-Wire [1–4] | 3P-R | 3P-CC | M&M p. 31 |
| Bone Lace, Kevlar | 6P-Q | 6P-N | M&M p. 27 |
| Cyberfins | Legal | 3P-N | M&M p. 28 |
| Interal Voice Mask [1–6] (also misspelled), +High/+Low Frequency Mod | Legal | 6P-Q | M&M p. 19 |
| Optiscan Link, Optiscan Receiver | 5P-N | 3P-N | M&M p. 15 |
| Eyes, Light Systems | "1.50" | Legal | M&M p. 15 |
| Data Filter | 2P-R | Legal | M&M p. 22 |
| Tactical Sense Prog. (both) | 2P-R | 6P-R | M&M p. 23 |
| BattleTac FDDM, BattleTac IVIS | 4P-R | 5P-R | M&M p. 25 |
| RC Encryption Module [1–8] (both) | 4P-W | 8P-W | M&M p. 25 |
| Retract. Climbing Claws(CYB) | Legal | 6P-N | M&M p. 32 |
| Retract. Climbing Claws [CYBERLIMB MODS] | 3-N | 6P-N | M&M p. 32 |
| Armor: Ballistic [1–10], Armor: Impact [1–10] | 3-N | Legal | M&M p. 37 |
| Armor: Ablative [1–5] | 3-N | 4P-Q | M&M p. 37 |
| Cyberarm Gyromount | 3-N | 4P-R | M&M p. 37 |
| Cyber Holster | 3-N | 5P-N | M&M p. 39 |
| Cyberskates, Cyberskates Retract. | 3-N | Legal | M&M p. 39 |
| Telescoping Cyberlimb | 3-N | Legal | M&M p. 40 |
| Venom Sack (both) | 3-N | 4P-Q | M&M p. 43 |
| Nanite Hive, Nano-Bio sys. Guardian | Legal | 4P-R | M&M p. 91 |
| Direct Neural Interface | 3-N | 5P-Q | SR3 p. 303 |
| V Mod Second Pattern [1–6] | Legal | 3–Q | SR3 p. 302 |
| Tooth Comp. (storage) | 10P-Q | Legal | SR3 p. 298 |

### Labels and duplicates
- "Radio Receiver [4]" appears twice; the 5,000¥ one is Rating 5.
- "Rigger Decrypt. Mod [1]" at 175,000¥ / 12/10 days [CYBERLIMB MODS] is Rating 10.
- Typos: "Chiplack, Multi-slot 3", "Interal Voice Mask".
- "Eyes, Light Systems" has 1.50 in its legality field.
- Wrong page number: "Pair Kid Stealth Legs" cites sr3.303 (it's M&M p. 39).

### In M&M but missing from the app
- Independent Cybereyes: pair .5 / 15,000¥, single .3 / 10,000¥ (M&M p. 17)
- Cyberhand Safety: — / 800¥ (M&M p. 37)
- Cybergun accessories: Laser Sight .1 / 700¥, Silencer .2 / 1,000¥, Sound Suppresser .3 / 1,500¥ (M&M p. 41)
- Stepped Reflex Trigger: present only as "Wired Reflexes [n](step)" bundles, which is fine.

## Flagged for human review
- **CYBERLIMB MODS copies at 0 Essence** of headware and riggerware: Remote Control Deck, ECCM, RC Encryption, Decryption, Protocol Emulation. SR3 p. 303 leaves devices other than hand spurs, fingertip compartments and handblades "to the gamemaster's discretion". The M&M Equipment Capacity Cost Table (p. 36) wasn't checked in this pass. Keep, remove, or check against p. 36?
- **"Tactical Computer" and "Comp w/ BattleTac Mod." [CYBERLIMB MODS] at .50 Essence.** The book gives 1.5; I found no source for .5 in a limb.
- **"Smartlink II (Int)" at 3,200¥.** SR3 gives only the basic built-in smartlink at .25. I found no source for a built-in Smartlink-2 or its price.
- **"Horn Implants, Retract(CYB)" [CYBERLIMB MODS] at .10 Essence,** while every other (CYB) limb copy is 0.
- **+DS Scanner availability 1/1 hours:** the book gives "—" (it follows the sheath).
- **Commlink** exists only as the packaged half-Essence version (.15). SR3 p. 297 gives .3 when it isn't packaged with a radio or phone.
- **458 entries from other books** are in the SR3 file: ct, ssc, st, sr2 and n/sl are SR2 books (113 entries, hidden by the edition filter); cb1–4, cp, pw and ray have no local source. These are out of scope here and belong to audit phase 2.
- **"Body Index / Essence Index"** shows Bio Index against Essence + 3. That matches M&M p. 77 (Essence Index = Essence + 3).

## Passed (spot list)
Grade Essence and cost multipliers (alpha ×.8/×2, beta ×.6/×4, delta ×.5/×8, used cost ×.5). Cultured bioware ×.75 Bio Index / ×4 cost.

Data that matched the book:
- Wired reflexes, boosted reflexes, reaction enhancers, muscle replacement, vehicle control rig, bone lacing (SR3), dermal plating.
- All cranial cyberdecks, encephalon, math SPU, multi-slot chipjacks (MATRIX copies), RAS override, router.
- Biomonitor, body compartment items, hydraulic jacks, internal air tank, jolt-alert, magnetic system, cybergill.
- Smartlink-2 [BODYWARE], partial cyberlimbs, Quickness and Strength enhancement pricing, cyberskulls and torsos, eye weapons, oral weapons.
- SR3 eye, ear, headware and communications tables (apart from the items listed above).
