# Audit: SR3 Priorities, Point Buy, Edges & Flaws, Attributes — 2026-12-17

Sources (local OCR in source_books/):
- SR3 = Shadowrun, Third Edition (pp. 52-60 character creation, p. 56 racial modifications, pp. 244-245 improving attributes)
- SRComp = Shadowrun Companion, SR3 edition (pp. 13-31 point system and Edges & Flaws, pp. 37-43 metavariants)
- Matrix = Matrix (SR3), pp. 136-137 otaku creation (checked only where it touches these tabs)

## Summary
| Tab | Checked | Matches book | Fixed | Needs Dean's call |
|---|---|---|---|---|
| Priorities (standard table) | Master table, racial modifiers, spell points | Table, races, racial modifiers | Spell points when switching Adept/Aspected at Priority B | Street/High power-level tables |
| Point Buy | BP table, metavariants, caps, otaku | BP costs for race, magic, resources, metavariant, otaku | 5 bugs (below) | Starting BP 123 vs 120 |
| Edges & Flaws | All 46 edges and 57 flaws against the p. 31 tables and the rule text | All point values except Bad Karma (book contradicts itself) | 12 data entries, plus rule checks | Bad Karma -5/-6; point-buy cap reading |
| Attributes | Limits, maxima, Karma costs, creation rules, Reaction | Karma costs (2x / 3x), five-race limit table | 5 bugs (below) | Exceptional Attribute at creation |

## Priorities
Passed:
- Master Character Creation Table (SR3 p. 54): Race, Magic, Attributes 30/27/24/21/18, Skills 50/40/34/30/27, Resources 1,000,000/400,000/90,000/20,000/5,000.
- Racial Modifications Table (SR3 p. 56): all five races.
- Full magician 25 Spell Points, aspected 35 (SR3 pp. 54-55).

Fixed:
- Spell Points were set from the priority letter (A = 25, B = 35), so changing the Magic choice inside Priority B between Physical Adept and Aspected never updated them. Now set from the choice.

Needs review:
- **Street Level / High Level power levels** (attributes 24-12 / 34-22, skills, nuyen 250,000 / 2,000,000 etc.). These tables are not in SR3, the Companion, Magic in the Shadows or the Sprawl Survival Guide. If they're a house rule, they should be labelled as one; if they come from another book, tell me which.
- **SR3 otaku with priorities** (Matrix p. 136): otaku is its own category at Priority A and takes no Magic priority. The SR3 priority table has no otaku option. Proposed for the Decking/Matrix pass.

## Point Buy (SRComp pp. 13-15)
Passed: race 0/5/5/10/10, metavariant +5, otaku +30, full magician 30, aspected 25, adept 25, resources table (500¥ = -5 ... 1,000,000¥ = 30), attributes 2 BP per point, active skills 1 BP per point, 60 BP cap on skills.

Fixed:
1. **Aspected magicians cost 0 BP and got no Spell Points.** The menu offers "Aspected" but the cost code only knew "Aspected Magician". Now 25 BP and 35 Spell Points.
2. **Giant and Minotaur metavariants got no racial modifiers.** The list used "Giant"/"Minotaur", the modifier table "Giants"/"Minotaurs". Names unified; old saves with the plural names still load (SR2 had the same mismatch).
3. **Attribute cap:** the slider allowed 60 Attribute points (120 BP). SRComp p. 14 recommends at most 60 BP on Attributes, so the SR3 slider now stops at 30 points.
4. **Edges & Flaws Building Points were never counted.** The Edges & Flaws tab enforced a ±6 BP net but the points never reached Points Remaining. Now included (SRComp p. 16).
5. **Otaku** (Matrix p. 137, SRComp p. 15): may not spend BP on Magic and start with 5,000¥ whatever they spend on Resources (those BP raise the tribe's lifestyle). Magic is now locked to None and starting cash to 5,000¥ for SR3 otaku.
6. Changing race or unticking Metavariant left the metavariant's modifiers on the character. Now reset to the base race.

Needs review:
- Starting Building Points are 123. SRComp p. 13 recommends 120 and says most SR3 sample characters are around 123 (its worked example uses 123). Keep 123, change to 120, or make it a setting?
- Selling Spell Points for BP (5 Force Points per BP, SRComp p. 14) is not offered for SR3.

## Edges & Flaws (SRComp pp. 16-31)
Passed: every Edge and Flaw in the p. 31 tables is in the data file, and every point value matches the tables and rule text (now covered by a test), except:
- **Bad Karma**: rule text (p. 29) says -5, the Flaws Table (p. 31) says -6. The app uses -5 and the description now says so. Your call.

Data fixed (description, options or restrictions did not match the text):
- Exceptional Attribute: maximum is recalculated from the new limit (x1.5 round up), not +1 (p. 17 example: human Body 7 → max 11).
- Blind: -2 also applies when the flaw does not affect rigging/Matrix (p. 19); excludes Color Blind and Night Blindness.
- Deaf: the -1 option is "does not affect rigging/Matrix", not "rigger or decker" (p. 20).
- Amnesia: -2 = no personal memory but keeps skills; -5 = loses skills too (p. 22). Old labels were invented.
- Infirm: lowers the maximum of every Physical Attribute per point, not one chosen attribute (p. 20).
- Connected: 3 = one-way, 5 = two-way deal for one merchandise type (p. 26). Old labels said "limited/all contraband".
- Dependent, Compulsive: book value is "Variable", set by the gamemaster (pp. 22, 26); descriptions now say so.
- Codeslinger: anyone may take it (only Codeblock/Choker are decker-only); once only (p. 28).
- Human-Looking: elves, dwarfs and orks, never metavariants (p. 27). The data said "qualifying orks".
- Illiterate, Uneducated: full effects listed (Int x3 knowledge points, no academic skills, etc., pp. 23, 25).

Rule checks added (they were not enforced):
- Max 5 Edges and 5 Flaws (the Flaw picker was using the Edge limit constant).
- Can't take together: Blind/Color Blind, Blind/Night Blindness, Paraplegic/Quadriplegic, Bio-Rejection/Sensitive System, Combat Monster/Combat Paralysis, Pacifist/Total Pacifist, Codeslinger/Cracker, Illiterate or Uneducated with College/Technical School Education.
- Once only: Bonus Attribute Point, Codeslinger, Cracker, and any Edge/Flaw without a choice; others once per choice (Exceptional Attribute once per attribute, Aptitude/Incompetence not both on one skill).
- Requirements: Human-Looking (elf/dwarf/ork, not metavariant), Elf Poser and Night Vision (human), Magic Resistance (not Awakened), Astral Chameleon/Impressions and Focused Concentration (Awakened), Cracker (not otaku).
- Existing characters that break a rule (e.g. after changing race) get a warning list, nothing is removed.

Needs review:
- Point-buy cap: p. 13 says no more than 6 BP of Edges and 6 points of Flaws; p. 16 says no more than 6 BP gained or spent. The app keeps p. 16 (net ±6).
- Not yet applied in other tabs (to check in those passes): Illiterate/Uneducated knowledge points (Skills), Extra Contact / Friends Abroad / Friends in High Places (Contacts), Infirm and Will to Live (Attributes/condition monitor), Sensitive System essence doubling (Cyberware), Adrenaline Surge vs cyber/magic reaction (Cyberware/Magic), Lightning Reflexes vs Combat Sense (Magic).

## Attributes (SR3 pp. 55-56, 244-245; SRComp pp. 17, 37-43)
Passed: Karma costs (2 x new rating up to the limit, 3 x above it), base-race Racial Attribute Limit Table (all five races match; now tested against the table), Bonus Attribute Point.

Fixed:
1. **Metavariant limits were never used and were wrong.** Karma raises looked up limits by base race, so a Cyclops used Troll limits. The metavariant table also had maxima of limit + 3 instead of limit x 1.5 (e.g. Cyclops Strength 12/15, should be 12/18), and Giants had wrong limits. SR3 limits are now worked out as 6 + racial modifier, maximum = limit x 1.5 round up, which reproduces the book's five-race table exactly.
2. **Exceptional Attribute** added +1 to the maximum; the book recalculates it from the new limit (human Body: 7/11, not 7/10).
3. **Attributes could be raised past the Attribute Maximum** (from the maximum the dialog still charged 3x; above it, it charged "1").
4. **Creation:** attributes could be set to 0 (minimum is 1), and typing a larger number could overspend the Attribute points.
5. The Reaction "Value" column ignored racial modifiers (SR3 p. 56 uses the racial-modified attributes). The total column was already right.

Needs review / later passes:
- Exceptional Attribute lets that attribute reach 7 points at creation. SRComp is not explicit; Bonus Attribute Point says it "can raise the starting Attribute above the Racial Modified Limit". Keep?
- Muscle replacement Quickness does not affect Reaction (SR3 p. 301), but the Reaction total adds all cyber Quickness. Will fix in the Cyberware pass, item by item.
- Otaku Racial Modified Limits differ (Matrix p. 137: Mental +1, Physical -1). Decking pass.
- Not implemented: albinism, ghouls, shapeshifters (SRComp pp. 32-37).

## Tests added
- src/utils/sr3Chargen.test.js: racial modifiers (5 races + 14 metavariants) against the books, the Racial Attribute Limit Table, Exceptional Attribute, Karma costs, Spell Points, BP table.
- src/utils/sr3EdgesFlaws.test.js: every Edge/Flaw point value against p. 31, exclusions, once-only, requirements, limits.
- AttributesPanel.test.js: overspend, minimum 1, 3x cost above the limit, cap at the maximum, metavariant limits.
