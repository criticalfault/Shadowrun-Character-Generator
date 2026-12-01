import React, { useState, useEffect } from "react";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import NativeSelect from "@mui/material/NativeSelect";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import TextField from "@mui/material/TextField";
import LinearProgress from "@mui/material/LinearProgress";
import Box from "@mui/material/Box";
import { Container, Grid } from "@mui/material";
import skillsData from "../data/SR3/ActiveSkills.json";
import LanguageSkillsData from "../data/SR3/LanguageSkills.json";
import { edgeAttributeBonus } from "../utils/edgeAttributes";
function SR3SkillsPanel({
  currentCharacter,
  characterSkills,
  onUpdateSkills,
  activeSkillPoints,
  KnowledgeSkillsMax,
  LanguageSkillsMax,
}) {
  const ActiveSkills = [
    "Combat skills",
    "Build/Repair skills",
    "Physical skills",
    "Magical skills",
    "Social skills",
    "Survival skills",
    "Technical skills",
    "Vehicle skills",
    "Otaku (MATRIX) skills",
    "Martial Arts(MA)",
  ];
  const CUSTOM_KNOWLEDGE = "__custom__";
  // "Street (ST)" -> "ST"
  const categoryPrefix = (cat) => (String(cat).match(/\(([A-Z]+)\)\s*$/) || [])[1] ?? "";
  const KnowledgeSkills = [
    "6th World (SW)",
    "Academic Skills (AC)",
    "Area Knowledge (AK)",
    "Background (BK)",
    "Interests (IN)",
    "Program Design (PD)",
    "Street (ST)",
    "Survival (SV)",
    "System Familiarity (SF)",
  ];
  const skillCategory = Object.keys(skillsData);
  const CalcTotalSkillsRatings = (skillsList) => {
    let totalRatings = 0;
    skillsList.forEach(function (skill) {
      totalRatings += skill.cost;
    });
    return totalRatings;
  };

  const AcronymToAttribute = {
    QCK: "Quickness",
    STR: "Strength",
    BOD: "Body",
    WIL: "Willpower",
    INT: "Intelligence",
    CHA: "Charisma",
    RCT: "Reaction",
  };

  //Active Skills
  const [selectedSpecialization, setSelectedSpecialization] = useState("");
  const [selectedSkills, setSelectedSkills] = useState(
    characterSkills.filter((skill) => skill.type === "Active")
  );

  // Martial Arts Maneuvers (CC p.88) — 2 pts each, max = style rating
  const [selectedManeuvers, setSelectedManeuvers] = useState(
    characterSkills.filter((skill) => skill.type === "Maneuver")
  );
  const [maneuverSelections, setManeuverSelections] = useState({});
  const [selectedCategory, setSelectedCategory] = useState("Combat skills");
  const [skillRating, setSkillRating] = useState(1);
  const [skillPointsSpent, setSkillPointsSpent] = useState(
    CalcTotalSkillsRatings(
      characterSkills.filter((skill) => skill.type === "Active")
    )
  );
  const [newSkill, setNewSkill] = useState("Assault Rifles");
  const [newSkillAttribute, setNewSkillAttribute] = useState(skillsData["Combat skills"][0].attribute);

  //Knowledge Skills
  const [selectedKnowledgeSpecialization, setKnowledgeSelectedSpecialization] = useState("");
  const [selectedKnowledgeSkills, setKnowledgeSelectedSkills] = useState(
    characterSkills.filter((skill) => skill.type === "Knowledge")
  );
  const [selectedKnowledgeCategory, setKnowledgeSelectedCategory] =
    useState("Street (ST)");
  const [skillKnowledgeRating, setKnowledgeSkillRating] = useState(1);
  const [skillKnowledgePointsSpent, setKnowledgeSkillPointsSpent] = useState(
    CalcTotalSkillsRatings(
      characterSkills.filter((skill) => skill.type === "Knowledge")
    )
  );
  const [newKnowledgeSkill, setKnowledgeNewSkill] = useState("ST:Arms Dealers");
  // Custom knowledge skills: pick "Custom skill…" in the category's list and type a name.
  // Saved as "<prefix>:<name>" (e.g. "ST:Seattle Bars") like the built-in skills, with custom: true.
  const [customKnowledgeName, setCustomKnowledgeName] = useState("");
  const [knowledgeError, setKnowledgeError] = useState("");

  //Language Skills
  const [selectedLanguageSpecialization, setLanguageSelectedSpecialization] = useState("");
  const [selectedLanguageSkills, setLanguageSelectedSkills] = useState(
    characterSkills.filter((skill) => skill.type === "Language")
  );
  const [skillLanguageRating, setLanguageSkillRating] = useState(1);
  const [skillLanguagePointsSpent, setLanguageSkillPointsSpent] = useState(0);
  const [newLanguageSkill, setLanguageNewSkill] = useState("English");

  const handleAddManeuver = (styleName, maneuverName) => {
    if (!maneuverName) return;
    const maneuver = {
      name: maneuverName,
      cost: 2,
      rating: 1,
      attribute: "STR",
      specialization: "",
      type: "Maneuver",
      style: styleName,
    };
    setSelectedManeuvers((prev) => [...prev, maneuver]);
    setManeuverSelections((prev) => {
      const next = { ...prev };
      delete next[styleName];
      return next;
    });
  };

  const handleRemoveManeuver = (maneuver) => {
    setSelectedManeuvers((prev) => prev.filter((m) => m !== maneuver));
  };

  // Recalculate active skill costs whenever attributes or race bonuses change
  useEffect(() => {
    setSelectedSkills(prev => {
      const recalculated = prev.map(skill => {
        const attrName = AcronymToAttribute[skill.attribute] ?? skill.attribute;
        const attrVal = (parseInt(currentCharacter.attributes?.[attrName]) || 0)
                      + (parseInt(currentCharacter.raceBonuses?.[attrName]) || 0)
                      + edgeAttributeBonus(currentCharacter, attrName);
        const rating = parseInt(skill.rating);
        const costDiff = rating - attrVal;
        const cost = costDiff > 0 ? rating + costDiff : rating;
        return cost === skill.cost ? skill : { ...skill, cost };
      });
      return recalculated.some((s, i) => s !== prev[i]) ? recalculated : prev;
    });
  }, [currentCharacter.attributes, currentCharacter.raceBonuses, currentCharacter.edges]);

  useEffect(() => {
    //Actually remove the skills when they are deleted.
    onUpdateSkills([
      ...selectedSkills,
      ...selectedKnowledgeSkills,
      ...selectedLanguageSkills,
      ...selectedManeuvers,
    ]);
    //Update bar graphs for each category
    setSkillPointsSpent(
      CalcTotalSkillsRatings([...selectedSkills]) +
      CalcTotalSkillsRatings([...selectedManeuvers])
    );
    setKnowledgeSkillPointsSpent(
      CalcTotalSkillsRatings([...selectedKnowledgeSkills])
    );
    setLanguageSkillPointsSpent(
      CalcTotalSkillsRatings([...selectedLanguageSkills])
    );
  }, [selectedSkills, selectedKnowledgeSkills, selectedLanguageSkills, selectedManeuvers]);

  let skillCosts = {
    baseSkill: {
      active: [1.5, 2, 2.5],
      knowledge: [1, 1.5, 2],
    },
    specialization: {
      active: [0.5, 1, 1.5],
      knowledge: [0.5, 1, 1.5],
    },
    attributeCosts: {
      limit: 2,
      max: 3,
    },
  };

  // Handle CategoryChange events
  const handleCategoryChange = (event) => {
    setSelectedCategory(event.target.value);
    setNewSkill(skillsData[event.target.value][0].name);
    setNewSkillAttribute(skillsData[event.target.value][0].attribute);
    setSelectedSpecialization("");
  };

  const handleKnowledgeCategoryChange = (event) => {
    const cat = event.target.value;
    setKnowledgeSelectedCategory(cat);
    setKnowledgeNewSkill(skillsData[cat][0].name);
    setKnowledgeSelectedSpecialization("");
    setCustomKnowledgeName("");
    setKnowledgeError("");
  };

  //Handle Skill Change events
  const handleSkillChange = (event) => {
    let skill = event.target.value;
    let skillsReMap = {};
    skillsData[selectedCategory].map((element) => {
      skillsReMap[element.name] = element;
    });
    setNewSkill(skill);
    setNewSkillAttribute(skillsReMap[skill].attribute);
    setSelectedSpecialization(""); // Reset selected specialization when a new skill is selected
  };

  const handleKnowledgeSkillChange = (event) => {
    setKnowledgeNewSkill(event.target.value);
    setKnowledgeSelectedSpecialization(""); // Reset selected specialization when a new skill is selected
    setKnowledgeError("");
  };

  const handleSpecializationChange = (event) => {
    setSelectedSpecialization(event.target.value);
  };

  const handleLanguageSkillChange = (event) => {
    setLanguageNewSkill(event.target.value);
    setLanguageSelectedSpecialization(""); // Reset selected specialization when a new skill is selected
  };

  const AddSkillRating = (event) => {
    const rating = skillRating + 1;
    if (!isNaN(rating) && rating >= 1 && rating <= 6) {
      setSkillRating(rating);
    }
  };

  const RemoveSkillRating = (event) => {
    const rating = skillRating - 1;
    if (!isNaN(rating) && rating >= 1 && rating <= 6) {
      setSkillRating(rating);
    }
  };

  const handleRatingChange = (event) => {
    const rating = parseInt(event.target.value);
    if (!isNaN(rating) && rating >= 1 && rating <= 6) {
      setSkillRating(rating);
    }
  };

  const handleKnowledgeRatingChange = (event) => {
    const rating = parseInt(event.target.value);
    if (!isNaN(rating) && rating >= 1 && rating <= 6) {
      setKnowledgeSkillRating(rating);
    }
  };

  const AddKnowledgeRating = (event) => {
    const rating = skillKnowledgeRating + 1;
    if (!isNaN(rating) && rating >= 1 && rating <= 6) {
      setKnowledgeSkillRating(rating);
    }
  };

  const RemoveKnowledgeRating = (event) => {
    const rating = skillKnowledgeRating - 1;
    if (!isNaN(rating) && rating >= 1 && rating <= 6) {
      setKnowledgeSkillRating(rating);
    }
  };

  const handleLanguageRatingChange = (event) => {
    const rating = parseInt(event.target.value);
    if (!isNaN(rating) && rating >= 1 && rating <= 6) {
      setLanguageSkillRating(rating);
    }
  };

  const AddLanguageRating = (event) => {
    const rating = skillLanguageRating + 1;
    if (!isNaN(rating) && rating >= 1 && rating <= 6) {
      setLanguageSkillRating(rating);
    }
  };

  const RemoveLanguageRating = (event) => {
    const rating = skillLanguageRating - 1;
    if (!isNaN(rating) && rating >= 1 && rating <= 6) {
      setLanguageSkillRating(rating);
    }
  };

  const getSpecializationsForSkill = (skillName) => {
    const skill = skillsData[selectedCategory].find(
      (skill) => skill.name === skillName
    );
    return skill ? skill.specializations.map((spec) => spec.name) : [];
  };

  const handleAddSkill = () => {
    if (newSkill) {
      let costDiff =
        parseInt(skillRating) -
        (parseInt(
          currentCharacter.attributes[AcronymToAttribute[newSkillAttribute]]
        ) +
          parseInt(
            currentCharacter.raceBonuses[AcronymToAttribute[newSkillAttribute]]
          ) +
          edgeAttributeBonus(currentCharacter, AcronymToAttribute[newSkillAttribute]));
      let cost = skillRating;
      if (costDiff > 0) {
        cost += costDiff;
      }

      const skillToAdd = {
        name: newSkill,
        cost: cost,
        rating: skillRating,
        attribute: newSkillAttribute,
        specialization: selectedSpecialization,
        type: "Active",
      };
      setSelectedSkills((prevSkills) => [...prevSkills, skillToAdd]);
      setSkillPointsSpent((prevSkills) => prevSkills + skillRating);
      setNewSkill("");
      setSelectedSpecialization("");
      setNewSkillAttribute("INT");

      // Update the characterSkills array with the new skill
      const updatedSkills = [...characterSkills, skillToAdd];
      // Call the onUpdateSkills function to update the character state in the Dashboard component
      onUpdateSkills(updatedSkills);
    }
  };

  const handleKnowledgeAddSkill = () => {
    const isCustom = newKnowledgeSkill === CUSTOM_KNOWLEDGE;
    const customName = customKnowledgeName.trim();
    if (isCustom && !customName) {
      setKnowledgeError("Type a name for the custom skill.");
      return;
    }
    const skillName = isCustom
      ? `${categoryPrefix(selectedKnowledgeCategory)}:${customName}`
      : newKnowledgeSkill;
    if (isCustom && characterSkills.some((sk) => sk.type === "Knowledge" && sk.name.toLowerCase() === skillName.toLowerCase())) {
      setKnowledgeError(`${skillName} is already on the character.`);
      return;
    }
    if (newKnowledgeSkill) {
      setKnowledgeError("");
      let costDiff =
        skillKnowledgeRating - currentCharacter.attributes["Intelligence"];
      let cost = skillKnowledgeRating;
      if (costDiff > 0) {
        cost += costDiff;
      }
      const skillToAdd = {
        name: skillName,
        cost: cost,
        rating: skillKnowledgeRating,
        attribute: "INT",
        specialization: selectedKnowledgeSpecialization,
        type: "Knowledge",
        ...(isCustom ? { custom: true } : {}),
      };
      setKnowledgeSelectedSkills((prevSkills) => [...prevSkills, skillToAdd]);
      setKnowledgeSkillPointsSpent(
        (prevSkills) => prevSkills + skillKnowledgeRating
      );
      setKnowledgeNewSkill(isCustom ? CUSTOM_KNOWLEDGE : "");
      setCustomKnowledgeName("");
      setKnowledgeSkillRating(1);
      // Update the characterSkills array with the new skill
      const updatedSkills = [...characterSkills, skillToAdd];
      // Call the onUpdateSkills function to update the character state in the Dashboard component
      onUpdateSkills(updatedSkills);
    }
  };

  const handleLanguageAddSkill = () => {
    if (newLanguageSkill) {
      let costDiff =
        skillLanguageRating - currentCharacter.attributes["Intelligence"];
      let cost = skillLanguageRating;
      if (costDiff > 0) {
        cost += costDiff;
      }
      const skillToAdd = {
        name: newLanguageSkill,
        cost: cost,
        rating: skillLanguageRating,
        attribute: "INT",
        specialization: selectedLanguageSpecialization,
        type: "Language",
      };
      setLanguageSelectedSkills((prevSkills) => [...prevSkills, skillToAdd]);
      setLanguageSkillPointsSpent(
        (prevSkills) => prevSkills + skillLanguageRating
      );
      setLanguageNewSkill("");
      setLanguageSkillRating(1);
      // Update the characterSkills array with the new skill
      const updatedSkills = [...characterSkills, skillToAdd];
      // Call the onUpdateSkills function to update the character state in the Dashboard component
      onUpdateSkills(updatedSkills);
    }
  };

  const handleEditSkill = (index, type) => {
    try {
      let editedSkills = null;
      let skillToEdit = null;
      switch (type) {
        case "Active":
          editedSkills = [...selectedSkills];
          skillToEdit = editedSkills[index];
          setSelectedSpecialization(skillToEdit.specialization);
          setNewSkill(skillToEdit.name);
          setSkillRating(skillToEdit.rating);
          setNewSkillAttribute(skillToEdit.attribute);
          editedSkills.splice(index, 1);
          setSelectedSkills(editedSkills);
          break;

        case "Knowledge":
          editedSkills = [...selectedKnowledgeSkills];
          skillToEdit = editedSkills[index];
          if (skillToEdit !== undefined) {
            setKnowledgeSelectedSpecialization(
              skillToEdit.specialization ?? "None"
            );
            {
              const [prefix, ...rest] = String(skillToEdit.name).split(":");
              const category = KnowledgeSkills.find((cat) => categoryPrefix(cat) === prefix);
              const known = category && skillsData[category]?.some((sk) => sk.name === skillToEdit.name);
              if (category) setKnowledgeSelectedCategory(category);
              if (skillToEdit.custom || (category && !known)) {
                setKnowledgeNewSkill(CUSTOM_KNOWLEDGE);
                setCustomKnowledgeName(rest.join(":"));
              } else {
                setKnowledgeNewSkill(skillToEdit.name);
              }
            }
            setKnowledgeSkillRating(skillToEdit.rating);
            editedSkills.splice(index, 1);
            setKnowledgeSelectedSkills(editedSkills);
          }
          break;

        case "Language":
          editedSkills = [...selectedLanguageSkills];
          skillToEdit = editedSkills[index];
          setLanguageSelectedSpecialization(
            skillToEdit.specialization ?? "None"
          );
          setLanguageNewSkill(skillToEdit.name);
          setLanguageSkillRating(skillToEdit.rating);
          editedSkills.splice(index, 1);
          setLanguageSelectedSkills(editedSkills);
          break;

        default:
          break;
      }
    } catch (err) {
      console.log(err);
      alert(
        "There was an error editing the skill. This has been reported to the developer."
      );
    }
  };

  const handleRemoveSkill = (index, type) => {
    let editedSkills = null;
    switch (type) {
      case "Active":
        editedSkills = [...selectedSkills];
        editedSkills.splice(index, 1);
        setSelectedSkills(editedSkills);
        break;
      case "Knowledge":
        editedSkills = [...selectedKnowledgeSkills];
        editedSkills.splice(index, 1);
        setKnowledgeSelectedSkills(editedSkills);
        break;
      case "Language":
        editedSkills = [...selectedLanguageSkills];
        editedSkills.splice(index, 1);
        setLanguageSelectedSkills(editedSkills);
        break;
      default:
        break;
    }
  };

  return (
    <Container maxWidth="2xl">
      <Box sx={{ display: "flex", gap: "20px" }}>
        <Box
          sx={{
            flex: 1,
            background: "#fafafa",
            padding: "20px",
            marginBottom: "20px",
          }}
        >
          Active Skills {skillPointsSpent}/{activeSkillPoints}
          <LinearProgress
            variant="determinate"
            value={(skillPointsSpent / activeSkillPoints) * 100}
            sx={{ marginTop: "20px", marginBottom: "20px" }}
          />
        </Box>

        <Box
          sx={{
            flex: 1,
            background: "#fafafa",
            padding: "20px",
            marginBottom: "20px",
          }}
        >
          Knowledge Skills {skillKnowledgePointsSpent}/{KnowledgeSkillsMax}
          <LinearProgress
            variant="determinate"
            value={(skillKnowledgePointsSpent / KnowledgeSkillsMax) * 100}
            sx={{ marginTop: "20px", marginBottom: "20px" }}
          />
        </Box>

        <Box
          sx={{
            flex: 1,
            background: "#fafafa",
            padding: "20px",
            marginBottom: "20px",
          }}
        >
          Language Skills {skillLanguagePointsSpent}/{LanguageSkillsMax}
          <LinearProgress
            variant="determinate"
            value={(skillLanguagePointsSpent / LanguageSkillsMax) * 100}
            sx={{ marginTop: "20px" }}
          />
        </Box>
      </Box>

      <Grid container spacing={2}>
        <Grid size={12}>
          <Box sx={{ background: "#fafafa", padding: "20px" }}>
            <h3 style={{ paddingBottom: "20px" }}>Active Skills</h3>
            <FormControl>
              <InputLabel id="skill-label" shrink>Skills Categories</InputLabel>
              <NativeSelect
                id="skill-dropdown"
                value={selectedCategory}
                onChange={handleCategoryChange}
              >
                {skillCategory
                  .filter((cat) => ActiveSkills.includes(cat))
                  .map((catName) => (
                    <option key={catName} value={catName}>
                      {catName}
                    </option>
                  ))}
              </NativeSelect>
            </FormControl>
            <br></br>
            <br></br>
            {selectedCategory && (
              <FormControl style={{ width: "400px" }}>
                <InputLabel id="skill-label" shrink>{selectedCategory}</InputLabel>
                <NativeSelect
                  id="skill-dropdown"
                  value={newSkill}
                  data-attribute={newSkillAttribute}
                  onChange={handleSkillChange}
                >
                  {skillsData[selectedCategory].map((skill) => (
                    <option key={skill.name} value={skill.name}>
                      {skill.name}
                    </option>
                  ))}
                </NativeSelect>
              </FormControl>
            )}
            {newSkillAttribute && (
              <span style={{ marginLeft: "12px", fontSize: "0.85rem", color: "#666", verticalAlign: "middle" }}>
                Linked attribute: <strong>{AcronymToAttribute[newSkillAttribute] ?? newSkillAttribute}</strong>
              </span>
            )}
            <>
              <FormControl style={{ width: "400px", marginLeft: "20px" }}>
                <InputLabel id="specialization-label" shrink>
                  Specialization
                </InputLabel>
                <NativeSelect
                  id="specialization-dropdown"
                  value={selectedSpecialization}
                  onChange={handleSpecializationChange}
                >
                  <option value="">None</option>
                  {getSpecializationsForSkill(newSkill).map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </NativeSelect>
              </FormControl>
              <TextField
                style={{
                  width: "200px",
                  marginRight: "20px",
                  marginLeft: "20px",
                }}
                id="rating-input"
                label="Rating (1-6)"
                type="number"
                value={skillRating}
                onChange={handleRatingChange}
                InputProps={{
                  inputProps: { min: 1, max: 6 },
                }}
              />
              <Button
                onClick={AddSkillRating}
                variant="contained"
                color="primary"
                className="btn"
              >
                +
              </Button>{" "}
              &nbsp;&nbsp;
              <Button
                onClick={RemoveSkillRating}
                variant="contained"
                color="primary"
                className="btn"
              >
                -
              </Button>
            </>
            <Button
              variant="contained"
              color="primary"
              style={{ marginLeft: "20px" }}
              onClick={handleAddSkill}
            >
              Add Skill
            </Button>

            <h3 style={{ marginTop: "40px" }}>Knowledge Skills</h3>
            <FormControl style={{ width: "200px" }}>
              <InputLabel id="skill-label" shrink>Skills Categories</InputLabel>
              <NativeSelect
                id="skill-dropdown"
                value={selectedKnowledgeCategory}
                onChange={handleKnowledgeCategoryChange}
              >
                {skillCategory
                  .filter((cat) => KnowledgeSkills.includes(cat))
                  .map((catName) => (
                    <option key={catName} value={catName}>
                      {catName}
                    </option>
                  ))}
              </NativeSelect>
            </FormControl>
            <br></br>
            <br></br>
            {selectedKnowledgeCategory && (
              <FormControl style={{ width: "400px", marginBottom: "20px" }}>
                <InputLabel id="skill-label" shrink>
                  {selectedKnowledgeCategory}
                </InputLabel>
                <NativeSelect
                  id="skill-dropdown"
                  value={newKnowledgeSkill}
                  onChange={handleKnowledgeSkillChange}
                >
                  <option value={CUSTOM_KNOWLEDGE}>— Custom skill… —</option>
                  {skillsData[selectedKnowledgeCategory].map((skill) => (
                    <option key={skill.name} value={skill.name}>
                      {skill.name}
                    </option>
                  ))}
                </NativeSelect>
              </FormControl>
            )}
            {newKnowledgeSkill === CUSTOM_KNOWLEDGE && (
              <TextField
                style={{ width: "300px", marginLeft: "20px" }}
                label={`Custom skill name (saved as ${categoryPrefix(selectedKnowledgeCategory)}:…)`}
                placeholder="e.g. Seattle Bars"
                value={customKnowledgeName}
                onChange={(e) => { setCustomKnowledgeName(e.target.value); setKnowledgeError(""); }}
                inputProps={{ "aria-label": "Custom knowledge skill name" }}
              />
            )}
            <>
              <TextField
                style={{
                  width: "200px",
                  marginRight: "20px",
                  marginLeft: "20px",
                }}
                id="rating-input"
                label="Rating (1-6)"
                type="number"
                value={skillKnowledgeRating}
                onChange={handleKnowledgeRatingChange}
                InputProps={{
                  inputProps: { min: 1, max: 6 },
                }}
              />
              <Button
                onClick={AddKnowledgeRating}
                variant="contained"
                color="primary"
                className="btn"
              >
                +
              </Button>{" "}
              &nbsp;&nbsp;
              <Button
                onClick={RemoveKnowledgeRating}
                variant="contained"
                color="primary"
                className="btn"
              >
                -
              </Button>
            </>
            <Button
              variant="contained"
              color="primary"
              style={{ marginLeft: "20px" }}
              onClick={handleKnowledgeAddSkill}
            >
              Add Skill
            </Button>
            {knowledgeError && (
              <div style={{ color: "#a00", marginTop: "8px" }}>{knowledgeError}</div>
            )}

            <h3>Language Skills</h3>

            <FormControl style={{ width: "400px" }}>
              <InputLabel id="skill-label" shrink></InputLabel>
              <NativeSelect
                id="skill-dropdown"
                value={newLanguageSkill}
                onChange={handleLanguageSkillChange}
              >
                {LanguageSkillsData.map((skill) => (
                  <option key={skill.name} value={skill.name}>
                    {skill.name}
                  </option>
                ))}
              </NativeSelect>
            </FormControl>
            <>
              <TextField
                style={{
                  width: "200px",
                  marginRight: "20px",
                  marginLeft: "20px",
                }}
                id="rating-input"
                label="Rating (1-6)"
                type="number"
                value={skillLanguageRating}
                onChange={handleLanguageRatingChange}
                InputProps={{
                  inputProps: { min: 1, max: 6 },
                }}
              />
              <Button
                onClick={AddLanguageRating}
                variant="contained"
                color="primary"
                className="btn"
              >
                +
              </Button>{" "}
              &nbsp;&nbsp;
              <Button
                onClick={RemoveLanguageRating}
                variant="contained"
                color="primary"
                className="btn"
              >
                -
              </Button>
            </>
            <Button
              variant="contained"
              color="primary"
              style={{ marginLeft: "20px" }}
              onClick={handleLanguageAddSkill}
            >
              Add Skill
            </Button>
            <hr></hr>
            <h3>Active Skills</h3>
            <List style={{ maxWidth: "500px" }}>
              {characterSkills.filter(sk => sk.type === 'Active').map((skill, index) => (
                <ListItem key={index}>
                  <ListItemText
                    primary={
                      skill.specialization
                        ? `${skill.name} (${skill.rating - 1}) ->  ${skill.specialization} (${skill.rating + 1}) Cost:[${skill.cost}]`
                        : `${skill.name} (${skill.rating}) Cost:[${skill.cost}]`
                    }
                    secondary={AcronymToAttribute[skill.attribute] ?? skill.attribute}
                  />
                  <Button
                    color="primary"
                    onClick={() => handleEditSkill(index, skill.type)}
                  >
                    Edit
                  </Button>
                  <Button
                    color="secondary"
                    onClick={() => handleRemoveSkill(index, skill.type)}
                  >
                    Remove
                  </Button>
                </ListItem>
              ))}
            </List>
            {/* Martial Arts Maneuvers — Canon Companion p.88 */}
            {selectedSkills.filter((sk) => sk.name.startsWith("MA:")).length > 0 && (
              <>
                <h3 style={{ marginTop: "40px" }}>
                  Martial Arts Maneuvers{" "}
                  <small style={{ fontWeight: "normal", fontSize: "0.75rem" }}>
                    (Canon Companion p.88 — 2 pts each, max = style rating)
                  </small>
                </h3>
                {selectedSkills
                  .filter((sk) => sk.name.startsWith("MA:"))
                  .map((style) => {
                    const styleManeuvers = selectedManeuvers.filter(
                      (m) => m.style === style.name
                    );
                    const allManeuvers =
                      skillsData["Martial Arts(MA)"].find(
                        (s) => s.name === style.name
                      )?.specializations ?? [];
                    const availableManeuvers = allManeuvers.filter(
                      (m) => !styleManeuvers.find((sm) => sm.name === m.name)
                    );
                    const atMax = styleManeuvers.length >= style.rating;
                    const selected =
                      maneuverSelections[style.name] ??
                      availableManeuvers[0]?.name ??
                      "";

                    return (
                      <Box
                        key={style.name}
                        sx={{
                          mb: 2,
                          pl: 2,
                          borderLeft: "3px solid #1976d2",
                        }}
                      >
                        <strong>
                          {style.name} (Rating {style.rating}) —{" "}
                          {styleManeuvers.length}/{style.rating} maneuvers
                        </strong>
                        <List dense style={{ maxWidth: "500px" }}>
                          {styleManeuvers.map((m) => (
                            <ListItem key={m.name} dense>
                              <ListItemText
                                primary={`${m.name.replace("MN:", "")} [2 pts]`}
                              />
                              <Button
                                size="small"
                                color="secondary"
                                onClick={() => handleRemoveManeuver(m)}
                              >
                                Remove
                              </Button>
                            </ListItem>
                          ))}
                        </List>
                        {!atMax && availableManeuvers.length > 0 && (
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 2,
                              mt: 1,
                            }}
                          >
                            <FormControl>
                              <NativeSelect
                                value={selected}
                                onChange={(e) =>
                                  setManeuverSelections((prev) => ({
                                    ...prev,
                                    [style.name]: e.target.value,
                                  }))
                                }
                              >
                                {availableManeuvers.map((m) => (
                                  <option key={m.name} value={m.name}>
                                    {m.name.replace("MN:", "")}
                                  </option>
                                ))}
                              </NativeSelect>
                            </FormControl>
                            <Button
                              variant="contained"
                              size="small"
                              onClick={() =>
                                handleAddManeuver(style.name, selected)
                              }
                            >
                              Add Maneuver
                            </Button>
                          </Box>
                        )}
                        {atMax && (
                          <small style={{ color: "#666" }}>
                            Max maneuvers reached — raise style rating to learn more.
                          </small>
                        )}
                      </Box>
                    );
                  })}
              </>
            )}

            <h3>Knowledge Skills</h3>
            <List style={{ maxWidth: "500px" }}>
              {characterSkills.filter(sk => sk.type === 'Knowledge').map((skill, index) => (
                <ListItem key={index}>
                  <ListItemText
                    primary={
                      skill.specialization
                        ? `${skill.name} (${skill.rating - 1}) ->  ${
                            skill.specialization
                          } (${skill.rating + 1}) Cost:[${skill.cost}]`
                        : `${skill.name} (${skill.rating}) Cost:[${skill.cost}]`
                    }
                  />
                  <Button
                    color="primary"
                    onClick={() => handleEditSkill(index, skill.type)}
                  >
                    Edit
                  </Button>
                  <Button
                    color="secondary"
                    onClick={() => handleRemoveSkill(index, skill.type)}
                  >
                    Remove
                  </Button>
                </ListItem>
              ))}
            </List>

            <h3>Language Skills</h3>
            <List style={{ maxWidth: "500px" }}>
              {characterSkills.filter(sk => sk.type === 'Language').map((skill, index) => (
                <ListItem key={index}>
                  <ListItemText
                    primary={
                      skill.specialization
                        ? `${skill.name} (${skill.rating - 1}) ->  ${
                            skill.specialization
                          } (${skill.rating + 1}) Cost:[${skill.cost}]`
                        : `${skill.name} (${skill.rating}) Cost:[${skill.cost}]`
                    }
                  />
                  <Button
                    color="primary"
                    onClick={() => handleEditSkill(index, skill.type)}
                  >
                    Edit
                  </Button>
                  <Button
                    color="secondary"
                    onClick={() => handleRemoveSkill(index, skill.type)}
                  >
                    Remove
                  </Button>
                </ListItem>
              ))}
            </List>
          </Box>
        </Grid>
      </Grid>
    </Container>
  );
}

export default SR3SkillsPanel;
