import React from "react";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import Autocomplete from "@mui/material/Autocomplete";
import Alert from "@mui/material/Alert";
import Chip from "@mui/material/Chip";
import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import {
  CONTACT_LEVELS,
  CONTACT_KINDS,
  DATA_HAVENS,
  DATABASES,
  contactKind,
  isEarned,
  contactCosts,
  contactsTotalCost,
  contactUpkeep,
  contactPerks,
  friendsOfAFriend,
  karmaToRaise,
  freeContactAllowance,
  contactWarnings,
  dataHavenPreset,
} from "../utils/contacts";

const ARCHETYPES = [
  "Fixer", "Fence", "Mr. Johnson", "Talismonger", "Street Doc", "Bartender", "Info Broker",
  "Street Shaman", "Street Samurai", "Decker", "Rigger", "Mage", "Adept", "Face", "Bounty Hunter",
  "Smuggler", "Corporate Wage Slave", "Corporation Executive", "Journalist", "Police Officer",
  "Doctor", "Gang Leader", "Mercenary", "Security Sysop", "Deckmeister", "Otaku",
];

const nuyen = (n) => `${Number(n || 0).toLocaleString()}¥`;

function ContactsPanel(props) {
  const contacts = props.Contacts ?? [];
  const sr3 = props.Edition === "SR3";
  const finalized = props.step === "finalized";
  const edges = props.edges ?? [];
  const costs = sr3 ? contactCosts(contacts, edges) : [];
  const karmaLeft = (props.karma ?? 0) - (props.karmaSpent ?? 0);

  const save = (list) => props.updateContacts(list);

  const handleAddContact = () => {
    save([
      ...contacts,
      {
        Name: "",
        Kind: "person",
        // After creation, contacts can only come from roleplaying (SR3 p. 254).
        Type: sr3 && finalized ? "earned" : "purchased",
        Archtype: "",
        Level: 1,
        GeneralInfo: "",
      },
    ]);
  };

  const handleRemoveContact = (index) => save(contacts.filter((_, i) => i !== index));

  const update = (index, patch) => save(contacts.map((c, i) => (i === index ? { ...c, ...patch } : c)));

  const handleKindChange = (index, kind) => {
    const patch = { Kind: kind, Name: "", Archtype: "" };
    if (kind === "dataHaven") patch.Level = 2;
    if (kind === "database") patch.Level = 1;
    update(index, patch);
  };

  const handleNameChange = (index, contact, name) => {
    const patch = { Name: name ?? "" };
    if (contactKind(contact) === "dataHaven") {
      const preset = dataHavenPreset(name);
      if (preset) patch.Level = preset.level;
    }
    update(index, patch);
  };

  const handleRaise = (index, contact) => {
    const cost = karmaToRaise(contact);
    if (cost == null || cost > karmaLeft) return;
    const from = Number(contact.Level) || 1;
    update(index, { Level: from + 1 });
    props.onSpendKarma?.(cost);
    props.onChangeLog?.([
      ...(props.Log ?? []),
      {
        Type: "RaiseContact",
        Date: Date.now(),
        Amount: -cost,
        Notes: `Raised contact ${contact.Name || "(unnamed)"} from Level ${from} to ${from + 1} for ${cost} Karma.`,
      },
    ]);
  };

  const warnings = sr3 ? contactWarnings(contacts, { edges, flaws: props.flaws, skills: props.skills }) : [];
  const allowance = freeContactAllowance(edges);
  const freeUsed = costs.filter((c) => c.free).length;
  const upkeepTotal = sr3 ? contacts.reduce((s, c) => s + contactUpkeep(c), 0) : 0;

  return (
    <Box sx={{ background: "#fafafa !important", padding: "20px" }}>
      <h2>Contacts</h2>

      {sr3 && (
        <Box sx={{ mb: 2 }}>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1, mb: 1 }}>
            <Chip label={`Free Level 1 contacts: ${freeUsed} of ${allowance} used`} />
            <Chip label={`Contacts cost: ${nuyen(contactsTotalCost(contacts, edges))}`} />
            <Chip label={`Upkeep: ${nuyen(upkeepTotal)} per year (SRComp p. 60)`} />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Legwork: roll Etiquette (Street or Corporate) against TN 4; the contact's fee is its
            Charisma × Intelligence × 50 ÷ your successes (SR3 pp. 253–254). Matrix contacts use
            Etiquette (Matrix) (Matrix p. 126).
            {finalized
              ? " After creation, new contacts come from roleplaying and cost no nuyen; they usually start at Level 1 (SR3 p. 254)."
              : ""}
          </Typography>
          {warnings.map((w) => (
            <Alert key={w} severity="warning" sx={{ mt: 1 }}>{w}</Alert>
          ))}
        </Box>
      )}

      <Button variant="contained" color="primary" onClick={handleAddContact} style={{ marginBottom: "20px" }}>
        Add Contact
      </Button>

      <Stack spacing={2}>
        {contacts.map((contact, index) => {
          const kind = sr3 ? contactKind(contact) : "person";
          const lvl = Number(contact.Level) || 1;
          const fof = sr3 ? friendsOfAFriend(contact) : null;
          const raiseCost = sr3 && finalized ? karmaToRaise(contact) : null;
          const fixedLevel = kind === "dataHaven" && dataHavenPreset(contact.Name)?.fixedLevel;
          const cost = costs[index];
          return (
            <Card key={index} variant="outlined" data-testid="contact-card">
              <CardContent>
                <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ alignItems: { md: "center" } }}>
                  {sr3 && (
                    <FormControl sx={{ minWidth: 140 }}>
                      <InputLabel shrink>Kind</InputLabel>
                      <Select
                        label="Kind"
                        value={kind}
                        onChange={(e) => handleKindChange(index, e.target.value)}
                        inputProps={{ "aria-label": "Contact kind" }}
                      >
                        {Object.entries(CONTACT_KINDS).map(([k, label]) => (
                          <MenuItem key={k} value={k}>{label}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}

                  {kind === "person" ? (
                    <TextField
                      label="Contact Name"
                      value={contact.Name}
                      onChange={(e) => update(index, { Name: e.target.value })}
                      sx={{ flex: 2 }}
                    />
                  ) : (
                    <Autocomplete
                      freeSolo
                      sx={{ flex: 2, minWidth: 220 }}
                      options={(kind === "dataHaven" ? DATA_HAVENS : DATABASES).map((d) => d.name)}
                      value={contact.Name || ""}
                      onInputChange={(e, v) => handleNameChange(index, contact, v)}
                      renderInput={(params) => (
                        <TextField {...params} label={kind === "dataHaven" ? "Data haven" : "Database"} />
                      )}
                    />
                  )}

                  {kind === "person" && (
                    <Autocomplete
                      freeSolo
                      sx={{ flex: 1, minWidth: 180 }}
                      options={ARCHETYPES}
                      value={contact.Archtype || ""}
                      onInputChange={(e, v) => update(index, { Archtype: v ?? "" })}
                      renderInput={(params) => <TextField {...params} label="Archetype" />}
                    />
                  )}

                  {kind !== "database" && (
                    <FormControl sx={{ minWidth: 170 }}>
                      <InputLabel shrink>Level</InputLabel>
                      <Select
                        label="Level"
                        value={lvl}
                        disabled={Boolean(fixedLevel) || (sr3 && finalized && !isEarned(contact))}
                        onChange={(e) => update(index, { Level: Number(e.target.value) })}
                        inputProps={{ "aria-label": "Contact level" }}
                      >
                        {[1, 2, 3].map((n) => (
                          <MenuItem
                            key={n}
                            value={n}
                            // Contacts earned in play never start at Level 3 (SR3 p. 254).
                            disabled={sr3 && isEarned(contact) && n === 3}
                          >
                            {n} - {CONTACT_LEVELS[n].label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}

                  <Button color="secondary" onClick={() => handleRemoveContact(index)}>Remove</Button>
                </Stack>

                <TextField
                  label="General Info"
                  value={contact.GeneralInfo ?? ""}
                  onChange={(e) => update(index, { GeneralInfo: e.target.value })}
                  fullWidth
                  multiline
                  sx={{ mt: 2 }}
                />

                {sr3 && (
                  <Box sx={{ mt: 1.5 }}>
                    <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, mb: 1 }}>
                      <Chip
                        size="small"
                        color={isEarned(contact) || cost?.free ? "success" : "default"}
                        label={isEarned(contact) ? "Earned in play" : cost?.free ? "Free contact" : `Cost ${nuyen(cost?.cost)}`}
                      />
                      <Chip size="small" label={`Upkeep ${nuyen(contactUpkeep(contact))}/year`} />
                      {fof && (
                        <Chip
                          size="small"
                          label={`Friends of a Friend: ${fof.perLevel} at each level (+6/+4/+2 TN) (SRComp p. 62)`}
                        />
                      )}
                    </Stack>
                    <Box component="ul" sx={{ m: 0, pl: 2.5 }} data-testid="contact-perks">
                      {contactPerks(contact).map((line) => (
                        <Typography component="li" variant="body2" key={line}>{line}</Typography>
                      ))}
                    </Box>
                    {raiseCost != null && (
                      <Button
                        size="small"
                        variant="outlined"
                        sx={{ mt: 1 }}
                        disabled={raiseCost > karmaLeft}
                        onClick={() => handleRaise(index, contact)}
                        title="Optional rule, with your gamemaster's approval (SRComp p. 60)"
                      >
                        Raise to Level {lvl + 1} ({raiseCost} Karma)
                      </Button>
                    )}
                  </Box>
                )}
              </CardContent>
            </Card>
          );
        })}
      </Stack>
    </Box>
  );
}

export default ContactsPanel;
