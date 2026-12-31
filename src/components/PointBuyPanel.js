// A new React component panel for Shadowrun 3rd Edition point buy system
import * as React from "react";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import { Box, Select, Typography, Slider, FormControlLabel, Checkbox } from "@mui/material";

import { SR3_RACE_MODIFIERS, normalizeRaceKey, sr3SpellPoints, SR3_BP_RACE, SR3_BP_MAGIC, SR3_BP_RESOURCES, SR3_BP_METAVARIANT, SR3_BP_OTAKU, SR3_MAX_BP_ATTRIBUTES, SR3_MAX_BP_SKILLS, SR3_OTAKU_STARTING_NUYEN, MAGICIAN_ADEPT, isMagicianAdept, magicianAdeptAllowed, minAttributePointsTotal } from '../utils/sr3Chargen';

export default function PointBuyPanelSR3(props) {
  const isSR3 = props.Edition === 'SR3';
  
  var maxPoints = 123;
  if(props.Edition === 'SR2'){
    maxPoints = 100;
  }
  const raceBonuses = {
    // SR3 racial modifiers and metavariants: see utils/sr3Chargen.js (SR3 p. 56, SRComp pp. 37-43)
    "SR3": { "raceBonuses": SR3_RACE_MODIFIERS },
    "SR2": {
      "raceBonuses": {
         "Cyclops":{
            Body: 5,
            Quickness: -1,
            Strength: 6,
            Charisma: -2,
            Willpower: -1,
            Intelligence: -2,
            "Notes": "+2 Target Number for Ranged Attacks, +1 Reach for Armed/Unarmed Combat",
        },
        Koborokuru:{
          Body: 1,
          Quickness: 0,
          Strength: 2,
          Charisma: 0,
          Willpower: 1,
          Intelligence: 0,
          Notes:"Thermographic Vision, Naturally immune to one kind of man made Toxin",
        },
        Fomori:{
          Body: 4,
          Quickness: -1,
          Strength: 3,
          Charisma: 0,
          Willpower: -1,
          Intelligence: -2,
          Notes: "Thermographic Vision, +1 Reach for Armed/Unarmed Combat",
        },
        Menehune:{
          Body: 2,
          Quickness: -1,
          Strength: 2,
          Charisma: 0,
          Willpower: 1,
          Intelligence: 0,
          Notes: "Thermographic Vision, Resistance (+2 Body) to any disease or toxin",
        },
        Hobgoblin:{
          Body: 2,
          Quickness: 0,
          Strength: 2,
          Charisma: -1,
          Willpower: 0,
          Intelligence: 0,
          Notes: "Low-light Vision",
        },
        Giant:{
          Body: 5,
          Quickness: -1,
          Strength: 5,
          Charisma: -2,
          Willpower: -1,
          Intelligence: -2,
          Notes: "Thermographic Vision, +1 Reach for Armed/Unarmed Combat",
        },
        Gnome:{
          Body: 1,
          Quickness: 0,
          Strength: 1,
          Charisma: 0,
          Willpower: 2,
          Intelligence: 0,
          Notes: "Thermographic Vision",
        },
        Oni:{
          Body: 3,
          Quickness: 0,
          Strength: 2,
          Charisma: -1,
          Willpower: 0,
          Intelligence: -1,
          Notes: "Low-light Vision",
        },
        Wakyambi:{
          Body: 0,
          Quickness: 0,
          Strength: 0,
          Charisma: 2,
          Willpower: 1,
          Intelligence: 0,
          Notes: "Low-Light Vision",
        },
        Ogre:{
          Body: 3,
          Quickness: 0,
          Strength: 2,
          Charisma: 0,
          Willpower: 0,
          Intelligence: -1,
          Notes: "No Low-Light Vision (unlike other Orks).",
        },
        Minotaur:{
          Body: 4,
          Quickness: -1,
          Strength: 3,
          Charisma: -1,
          Willpower: -1,
          Intelligence: -1,
          Notes: "Thermographic Vision, +1 Reach for Armed/Unarmed Combat, Dermal Armor (+1 Body)",
        },
        Satyr:{
          Body: 3,
          Quickness: -1,
          Strength: 2,
          Charisma: -1,
          Willpower: 1,
          Intelligence: -1,
          Notes: "Low-Light Vision",
        },
        "Night One":{
          Body: 0,
          Quickness: 2,
          Strength: 0,
          Charisma: 2,
          Willpower: 0,
          Intelligence: 0,
          Notes: "Mild Allergy to Sun Light",
        },
        Dryad:{
          Body: -1,
          Quickness: 1,
          Strength: -1,
          Charisma: 3,
          Willpower: 0,
          Intelligence: 0,
          Notes: "Mild allergy to urban areas, Animal Empathy Edge: only affects birds and small tree-living animals such as squirrels and chipmunks",
        },
        Human: {
          Body: 0,
          Quickness: 0,
          Strength: 0,
          Charisma: 0,
          Willpower: 0,
          Intelligence: 0,
          Notes: "",
        },
        Dwarf: {
          Body: 1,
          Quickness: -1,
          Strength: 2,
          Charisma: 0,
          Willpower: 1,
          Intelligence: 0,
          Notes:
            "Thermographic Vision, Resistance (+2 Body) to any disease or toxin",
        },
        Elf: {
          Body: 0,
          Quickness: 1,
          Strength: 0,
          Charisma: 2,
          Willpower: 0,
          Intelligence: 0,
          Notes: "Low-light Vision",
        },
        Ork: {
          Body: 3,
          Quickness: 0,
          Strength: 2,
          Charisma: -1,
          Willpower: 0,
          Intelligence: -1,
          Notes: "Low-light Vision",
        },
        Troll: {
          Body: 5,
          Quickness: -1,
          Strength: 4,
          Charisma: -2,
          Willpower: -1,
          Intelligence: -2,
          Notes: "Thermographic Vision, +1 Reach for Armed/Unarmed Combat, Dermal Armor (+1 Body)",
        },
      }
    }
  };
  const [pointsRemaining, setPointsRemaining] = React.useState(maxPoints);
  const [attributes, setAttributes] = React.useState(props.pointbuyAttributePoints);
  const [skills, setSkills] = React.useState(props.pointbuySkillPoints);
  const [extraForce, setExtraForce] = React.useState(props.pointbuyExtraForce);
  const [raceCost, setRaceCost] = React.useState(0);
  const [magicCost, setMagicCost] = React.useState(0);
  const [resourcesCost, setResourcesCost] = React.useState(0);
  const [metavariant, setMetavariant] = React.useState(props.IsMetaVariant);
  const [metaVariantType, setMetavariantType] = React.useState(props.metaVariantType)
  const [ghoul, setGhoul] = React.useState(props.IsGhoul);
  const [otaku, setOtaku] = React.useState(props.IsOtaku);

  const [Resource, setResource] = React.useState(props.chargenCash);
  const [Race, setRace] = React.useState(props.Race);
  const [Magic, setMagic] = React.useState(
    // Magician adepts need Magic in the Shadows; drop the choice if the book was turned off.
    isMagicianAdept(props.magicalChoice) && !magicianAdeptAllowed(props.Edition, props.BooksFilter) ? "None" : props.magicalChoice
  )
  const AvailableRaces = ["Human", "Troll", "Ork", "Dwarf", "Elf" ] // "Shapeshifter" <-- To be added later
  const MetaVariants = { "Troll":["Minotaur","Cyclops","Fomori", "Giant"],
                          "Dwarf":["Koborokuru","Menehune","Gnome"],
                          "Ork":["Ogre","Hobgoblin","Oni","Satyr"],
                          "Elf":["Wakyambi","Night One", "Dryad"],
                          "Human":['Human'],
                          "Shapeshifter":['Shapeshifter']
                        };
  const AvailableShapeShifterForms = ["Bear","Eagle","Fox","Leopard","Seal","Tiger","Wolf"];
  const AvailableMagics = ["None", "Full Magician", "Physical Adept", "Aspected"]
  if (magicianAdeptAllowed(props.Edition, props.BooksFilter)) AvailableMagics.push(MAGICIAN_ADEPT); // MitS p. 22
  var AvailableResources = [500, 5000, 20000, 90000, 200000, 400000, 650000, 1000000]
  if(props.Edition === 'SR2'){
    AvailableResources = [0, 500, 5000, 90000, 200000, 400000, 650000, 1000000] 
  }

  
  const handleResourceChange = (resource) => {
    setResource(resource.target.value);
  }

  // Racial modifiers for a race or metavariant name (older saves used "Giants"/"Minotaurs").
  const bonusesFor = (name) => raceBonuses[props.Edition].raceBonuses[normalizeRaceKey(name)];

  const handleRaceChange = (race) => {
    setRace(race.target.value);
    // A metavariant belongs to one base race, so a new race clears it.
    if (metaVariantType) {
      setMetavariantType('');
      props.ChangeMetaVariantType('');
    }
    props.ChangeRaceBonuses(bonusesFor(race.target.value));
  };

  const handleMagicChange = (magic) => {
    setMagic(magic.target.value);
  };

  const handleMetaVariantChange = (meta) => {
    setMetavariantType(meta.target.value);
    props.ChangeMetaVariantType(meta.target.value)
    const bonuses = bonusesFor(meta.target.value);
    if (bonuses) props.ChangeRaceBonuses(bonuses);
  }

  const handleMetavariantToggle = () => {
    const next = !metavariant;
    setMetavariant(next);
    if (!next) {
      // Back to the base race's modifiers
      setMetavariantType('');
      props.ChangeMetaVariantType('');
      props.ChangeRaceBonuses(bonusesFor(Race));
    }
  };

  // SR3 otaku: no Magic, and 5,000 nuyen whatever is spent on Resources;
  // Resources Building Points raise the tribe's lifestyle instead (Matrix p. 137).
  const otakuSR3 = isSR3 && otaku;
  React.useEffect(() => {
    if (otakuSR3 && Magic !== 'None') setMagic('None');
  }, [otakuSR3]);

  // Every Attribute needs at least 1 after racial modifiers (SR3 p. 55), so that many points must be bought.
  const minAttributes = minAttributePointsTotal(
    { raceBonuses: bonusesFor((metavariant && metaVariantType) || Race), edges: props.edges }, props.Edition
  );
  React.useEffect(() => {
    if (isSR3 && attributes < minAttributes) setAttributes(minAttributes);
  }, [isSR3, attributes, minAttributes]);

  // Net Building Points of Edges (cost) and Flaws (gain), SRComp p. 16.
  const edgesFlawsBP = isSR3
    ? [...(props.edges ?? []), ...(props.flaws ?? [])].reduce((sum, item) => sum + (Number(item?.cost) || 0), 0)
    : 0;

  React.useEffect(() => {
    props.ChangeMaxAttributes(attributes);
    props.ChangeMaxSkills(skills);
    props.ChangeMagic(Magic);
    props.ChangeRace(Race);
    props.ChangeMaxCash(otakuSR3 ? SR3_OTAKU_STARTING_NUYEN : Resource)
    props.ChangeIsOtakuOption(otaku);
    props.ChangePointBuyAttributes(attributes);
    props.ChangePointBuySkills(skills);
    props.ChangeIsGhoulOption(ghoul)
    props.ChangeIsMetavariantOption(metavariant);
    props.ChangePointBuyExtraForce(extraForce);

    let rCost, mCost, resCost;
    if (isSR3) {
      // Building Points Table, SRComp p. 14
      rCost = SR3_BP_RACE[Race] ?? 0;
      mCost = SR3_BP_MAGIC[Magic] ?? 0;
      resCost = SR3_BP_RESOURCES[Resource] ?? 0;
      const sp = sr3SpellPoints(Magic);
      if (sp > 0) props.ChangeMaxSpellPoints(sp);
    } else {
      // SR2
      resCost = { 0: -5, 500: -5, 5000: 5, 90000: 10, 200000: 15, 400000: 20, 650000: 25, 1000000: 30 }[Resource] ?? 0;
      mCost = { None: 0, 'Full Magician': 20, 'Aspected Magician': 15, Aspected: 15, 'Physical Adept': 15 }[Magic] ?? 0;
      rCost = { Human: 0, Troll: 10, Elf: 10, Dwarf: 10, Ork: 10, Shapeshifter: 25 }[Race] ?? 0;
      if (Magic === 'Full Magician' || Magic === 'Aspected Magician' || Magic === 'Aspected') {
        props.ChangeMaxSpellPoints(30 + extraForce);
      }
    }
    setRaceCost(rCost);
    setMagicCost(mCost);
    setResourcesCost(resCost);

    let total = (attributes * 2) + skills + rCost + mCost + resCost;
    if(extraForce !== 0){
      total += (extraForce/2);
    }
    if (metavariant && isSR3) total += SR3_BP_METAVARIANT;
    if (ghoul) total += 10;
    if (otaku) total += SR3_BP_OTAKU;
    total += edgesFlawsBP;
    setPointsRemaining(maxPoints - total);
    props.ChangePointsRemaining(maxPoints - total);
  }, [attributes, skills, metavariant, ghoul, otaku, Race, Magic, Resource, extraForce, edgesFlawsBP]);

  var metaVariantLabel = "Metavariant (+5)";
  if(props.Edition === 'SR2'){
    metaVariantLabel = "Metavariant";
  }


  return (
    <Box sx={{ padding: 2 }}>
      <Typography variant="h6">Point Buy Allocation</Typography>
      <Typography variant="body1">Points Remaining: {pointsRemaining}</Typography>
      <hr></hr>
      <Typography variant="body1">Attribute Cost: {attributes*2}</Typography>
      <Typography variant="body1">Skill Cost: {skills}</Typography>
      <Typography variant="body1">Race Cost: {raceCost}</Typography>
      <Typography variant="body1">Magic Cost: {magicCost}</Typography>
      <Typography variant="body1">Resource Cost: {resourcesCost}{otakuSR3 ? " (tribe lifestyle; otaku start with 5,000¥)" : ""}</Typography>
      {isSR3 ? <Typography variant="body1">Edges &amp; Flaws: {edgesFlawsBP}</Typography> : ""}
      <hr></hr>
      <Box mt={2}>
        <Typography gutterBottom>Attributes (2 pts each) [ {attributes} ]</Typography>
        {isSR3 && <Typography variant="body2" color="text.secondary">At least {minAttributes}, so that no Attribute is below 1 after racial modifiers (SR3 p. 55)</Typography>}
        <Slider value={attributes} onChange={(e, val) => setAttributes(val)} min={isSR3 ? minAttributes : 1} max={isSR3 ? SR3_MAX_BP_ATTRIBUTES / 2 : 60} step={1} valueLabelDisplay="auto" />
      </Box>

      <Box mt={2}>
        <Typography gutterBottom>Skills (1 pt each) [ {skills} ]</Typography>
        <Slider value={skills} onChange={(e, val) => setSkills(val)} min={1} max={isSR3 ? SR3_MAX_BP_SKILLS : 60} step={1} valueLabelDisplay="auto" />
      </Box>

      {(props.Edition === 'SR2') ?
      <Box mt={2}>
        <Typography gutterBottom>Extra Force Points (1 pt per 2) [ {extraForce} ]</Typography>
        <Slider value={extraForce} onChange={(e, val) => setExtraForce(val)} min={0} max={60} step={2} valueLabelDisplay="auto" />
      </Box>
      : ""}

      <Box mt={2}>
        <FormControlLabel
          control={<Checkbox checked={metavariant} onChange={handleMetavariantToggle} />}
          label={metaVariantLabel}
        />
        {/* <FormControlLabel
          control={<Checkbox checked={ghoul} onChange={() => setGhoul(!ghoul)} />}
          label="Ghoul (+10)"
        /> */}
        {(props.Edition === 'SR3') ?
        
          <FormControlLabel
            control={<Checkbox checked={otaku} onChange={() => setOtaku(!otaku)} />}
            label="Otaku (+30)"
          /> : 
        ''}
      </Box>

      <Box mt={2}>
        <FormControl fullWidth>
          <InputLabel id="race-select-label" shrink>Race</InputLabel>
          <Select
            id="race-select"
            value={Race}
            label="race"
            onChange={handleRaceChange}
            style={{ width: "50%", marginBottom: "20px" }}
          >
            {AvailableRaces.map((race) => {
              return (
                <MenuItem key={race} value={race}>
                  {race}
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
      </Box>

      {( (metavariant) ? 
        <Box mt={2}>
        <FormControl fullWidth>
          <InputLabel id="race-select-label" shrink>Meta Variant Type</InputLabel>
          <Select
            id="race-select"
            value={metaVariantType}
            label="race"
            onChange={handleMetaVariantChange}
            style={{ width: "50%", marginBottom: "20px" }}
          >
            {(MetaVariants[Race] ?? []).map((race) => {
              return (
                <MenuItem key={race} value={race}>
                  {race}
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
      </Box>
      : ""
      )}

      <Box mt={2}>
        <FormControl fullWidth>
          <InputLabel id="race-select-label" shrink>Magic</InputLabel>
          <Select
            id="magic-select"
            value={Magic}
            label="magic"
            onChange={handleMagicChange}
            disabled={otakuSR3}
            style={{ width: "50%", marginBottom: "20px" }}
          >
            {AvailableMagics.map((magic) => {
              return (
                <MenuItem key={magic} value={magic}>
                  {magic}
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
      </Box>

      <Box mt={2}>
        <FormControl fullWidth>
          <InputLabel id="resouce-select-label" shrink>Resources</InputLabel>
          <Select
            id="resource-select"
            value={Resource}
            label="Resource"
            onChange={handleResourceChange}
            style={{ width: "50%", marginBottom: "20px" }}
          >
            {AvailableResources.map((resource) => {
              return (
                <MenuItem key={resource} value={resource}>
                  {resource}
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
      </Box>
    </Box>
  );
}