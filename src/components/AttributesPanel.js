import React, { useState } from 'react';
import './AttributesPanel.css';
import Button from '@mui/material/Button';
import Modal from '@mui/material/Modal';
import Box from '@mui/material/Box';
import { calcEssence, calcBioIndex, effectiveMagic } from '../utils/essence';
import { reactionExcludedQuickness } from '../utils/cyberware';
import { biowareAttributeBonuses } from '../utils/attributeMods';
import { getEdgeAttributeBonuses, exceptionalAttributeBonus } from '../utils/edgeAttributes';
import { effectiveRaceKey, sr3RacialLimit, sr3AttributeKarmaCost, minAttributePoints, SR3_ATTRIBUTES } from '../utils/sr3Chargen';

export default function AttributesPanel(props) {

    const style = {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 400,
        bgcolor: 'background.paper',
        border: '2px solid #000',
        boxShadow: 24,
        p: 4,
    };

    const AttributeMax = React.useRef(6);
    const [Body, setBody] = React.useState(props.currentCharacter.attributes.Body);
    const [Quickness, setQuickness] = React.useState(props.currentCharacter.attributes.Quickness);
    const [Strength, setStrength] = React.useState(props.currentCharacter.attributes.Strength);
    const [Charisma, setCharisma] = React.useState(props.currentCharacter.attributes.Charisma);
    const [Intelligence, setIntelligence] = React.useState(props.currentCharacter.attributes.Intelligence);
    const [Willpower, setWillpower] = React.useState(props.currentCharacter.attributes.Willpower);
    const [Initative] = React.useState(props.currentCharacter.attributes.Initative);
    const [open, setOpen] = useState(false);
    const handleClose = () => setOpen(false);
    const handleOpen  = () => setOpen(true);

    const KarmaCosts = {
        "SR3":{
            // SR3 Racial Modified Limits and Attribute Maximums come from utils/sr3Chargen.js
            // (SR3 p. 245 for the five races, SRComp pp. 37-43 for metavariants).
            "costs":{
                'underLimit':2,
                'overLimit':3,
            },
        },
        "SR2":{
            "costs":{
                'underLimit':1,
                'overLimit':2,
            },
            "racialLimits":{
                "Cyclops":{
                    "Body":{
                        "limit":11,
                        "max":14
                    },
                    "Quickness":{
                        "limit":5,
                        "max":8
                    },
                    "Strength":{
                        "limit":12,
                        "max":15
                    },
                    "Charisma":{
                        "limit":4,
                        "max":7
                    },
                    "Intelligence":{
                        "limit":4,
                        "max":7
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }
                },
                "Koborokuru":{
                    "Body":{
                        "limit":7,
                        "max":10
                    },
                    "Quickness":{
                        "limit":6,
                        "max":9
                    },
                    "Strength":{
                        "limit":8,
                        "max":11
                    },
                    "Charisma":{
                        "limit":6,
                        "max":9
                    },
                    "Intelligence":{
                        "limit":7,
                        "max":10
                    },
                    "Willpower":{
                        "limit":7,
                        "max":10
                    }
                },
                "Fomori":{
                    "Body":{
                        "limit":10,
                        "max":13
                    },
                    "Quickness":{
                        "limit":5,
                        "max":8
                    },
                    "Strength":{
                        "limit":9,
                        "max":12
                    },
                    "Charisma":{
                        "limit":6,
                        "max":9
                    },
                    "Intelligence":{
                        "limit":4,
                        "max":7
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }
                },
                "Giants":{
                    "Body":{
                        "limit":10,
                        "max":13
                    },
                    "Quickness":{
                        "limit":4,
                        "max":7
                    },
                    "Strength":{
                        "limit":9,
                        "max":12
                    },
                    "Charisma":{
                        "limit":2,
                        "max":5
                    },
                    "Intelligence":{
                        "limit":4,
                        "max":7
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }
                },
                "Menehune":{
                    "Body":{
                        "limit":8,
                        "max":11
                    },
                    "Quickness":{
                        "limit":6,
                        "max":9
                    },
                    "Strength":{
                        "limit":7,
                        "max":10
                    },
                    "Charisma":{
                        "limit":6,
                        "max":9
                    },
                    "Intelligence":{
                        "limit":6,
                        "max":9
                    },
                    "Willpower":{
                        "limit":7,
                        "max":10
                    }
                },
                "Hobgoblin":{
                    "Body":{
                        "limit":8,
                        "max":11
                    },
                    "Quickness":{
                        "limit":6,
                        "max":9
                    },
                    "Strength":{
                        "limit":8,
                        "max":11
                    },
                    "Charisma":{
                        "limit":5,
                        "max":8
                    },
                    "Intelligence":{
                        "limit":6,
                        "max":9
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }    
                },
                "Giant":{
                    "Body":{
                        "limit":10,
                        "max":13
                    },
                    "Quickness":{
                        "limit":5,
                        "max":8
                    },
                    "Strength":{
                        "limit":11,
                        "max":14
                    },
                    "Charisma":{
                        "limit":4,
                        "max":7
                    },
                    "Intelligence":{
                        "limit":4,
                        "max":7
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }
                },
                "Gnome":{
                    "Body":{
                        "limit":7,
                        "max":10
                    },
                    "Quickness":{
                        "limit":6,
                        "max":9
                    },
                    "Strength":{
                        "limit":7,
                        "max":10
                    },
                    "Charisma":{
                        "limit":6,
                        "max":9
                    },
                    "Intelligence":{
                        "limit":6,
                        "max":9
                    },
                    "Willpower":{
                        "limit":8,
                        "max":11
                    }
                },
                "Oni":{
                    "Body":{
                        "limit":8,
                        "max":11
                    },
                    "Quickness":{
                        "limit":6,
                        "max":9
                    },
                    "Strength":{
                        "limit":8,
                        "max":11
                    },
                    "Charisma":{
                        "limit":5,
                        "max":8
                    },
                    "Intelligence":{
                        "limit":5,
                        "max":8
                    },
                    "Willpower":{
                        "limit":7,
                        "max":10
                    }
                },
                "Wakyambi":{
                    "Body":{
                        "limit":6,
                        "max":9
                    },
                    "Quickness":{
                        "limit":6,
                        "max":9
                    },
                    "Strength":{
                        "limit":6,
                        "max":9
                    },
                    "Charisma":{
                        "limit":8,
                        "max":11
                    },
                    "Intelligence":{
                        "limit":6,
                        "max":9
                    },
                    "Willpower":{
                        "limit":7,
                        "max":10
                    }
                },
                "Ogre":{
                    "Body":{
                        "limit":9,
                        "max":12
                    },
                    "Quickness":{
                        "limit":6,
                        "max":9
                    },
                    "Strength":{
                        "limit":8,
                        "max":11
                    },
                    "Charisma":{
                        "limit":6,
                        "max":9
                    },
                    "Intelligence":{
                        "limit":5,
                        "max":8
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }
                },
                "Minotaur":{
                    "Body":{
                        "limit":10,
                        "max":13
                    },
                    "Quickness":{
                        "limit":5,
                        "max":8
                    },
                    "Strength":{
                        "limit":9,
                        "max":12
                    },
                    "Charisma":{
                        "limit":5,
                        "max":8
                    },
                    "Intelligence":{
                        "limit":5,
                        "max":8
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }

                },
                "Satyr":{
                    "Body":{
                        "limit":9,
                        "max":12
                    },
                    "Quickness":{
                        "limit":5,
                        "max":8
                    },
                    "Strength":{
                        "limit":8,
                        "max":11
                    },
                    "Charisma":{
                        "limit":5,
                        "max":8
                    },
                    "Intelligence":{
                        "limit":5,
                        "max":8
                    },
                    "Willpower":{
                        "limit":7,
                        "max":10
                    }
                },
                "Night One":{
                    "Body":{
                        "limit":6,
                        "max":9
                    },
                    "Quickness":{
                        "limit":8,
                        "max":11
                    },
                    "Strength":{
                        "limit":6,
                        "max":9
                    },
                    "Charisma":{
                        "limit":8,
                        "max":11
                    },
                    "Intelligence":{
                        "limit":6,
                        "max":9
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }
                },
                "Dryad":{
                    "Body":{
                        "limit":5,
                        "max":8
                    },
                    "Quickness":{
                        "limit":7,
                        "max":10
                    },
                    "Strength":{
                        "limit":5,
                        "max":8
                    },
                    "Charisma":{
                        "limit":9,
                        "max":12
                    },
                    "Intelligence":{
                        "limit":6,
                        "max":9
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }
                },
                "Elf":{ 
                    "Body":{
                        "limit":6,
                        "max":9
                    },
                    "Quickness":{
                        "limit":7,
                        "max":11
                    },
                    "Strength":{
                        "limit":6,
                        "max":9
                    },
                    "Charisma":{
                        "limit":8,
                        "max":12
                    },
                    "Intelligence":{
                        "limit":6,
                        "max":9
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }
                },
                "Dwarf":{
                    "Body":{
                        "limit":7,
                        "max":11
                    },
                    "Quickness":{
                        "limit":5,
                        "max":8
                    },
                    "Strength":{
                        "limit":8,
                        "max":12
                    },
                    "Charisma":{
                        "limit":6,
                        "max":9
                    },
                    "Intelligence":{
                        "limit":6,
                        "max":9
                    },
                    "Willpower":{
                        "limit":7,
                        "max":11
                    }
                },
                "Ork":{
                    "Body":{
                        "limit":9,
                        "max":14
                    },
                    "Quickness":{
                        "limit":6,
                        "max":9
                    },
                    "Strength":{
                        "limit":8,
                        "max":12
                    },
                    "Charisma":{
                        "limit":5,
                        "max":8
                    },
                    "Intelligence":{
                        "limit":5,
                        "max":8
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }
                },
                "Troll":{
                  "Body":{
                        "limit":11,
                        "max":17
                    },
                    "Quickness":{
                        "limit":5,
                        "max":8
                    },
                    "Strength":{
                        "limit":10,
                        "max":15
                    },
                    "Charisma":{
                        "limit":4,
                        "max":6
                    },
                    "Intelligence":{
                        "limit":4,
                        "max":6
                    },
                    "Willpower":{
                        "limit":5,
                        "max":8
                    }
                
                },
                "Human":{
                    "Body":{
                        "limit":6,
                        "max":9
                    },
                    "Quickness":{
                        "limit":6,
                        "max":9
                    },
                    "Strength":{
                        "limit":6,
                        "max":9
                    },
                    "Charisma":{
                        "limit":6,
                        "max":9
                    },
                    "Intelligence":{
                        "limit":6,
                        "max":9
                    },
                    "Willpower":{
                        "limit":6,
                        "max":9
                    }
                }
            }
        }
    }
    
    const handleChangeAttribute = (event) => {
        const attributesArray = {'Body':Body,'Quickness':Quickness,'Strength':Strength,'Charisma':Charisma,'Intelligence':Intelligence,'Willpower':Willpower};
        let attribute = event.target.name;
        let value = event.target.value;
        let AttributeSum = (parseInt(Body)+parseInt(Quickness)+parseInt(Strength)+parseInt(Charisma)+parseInt(Intelligence)+parseInt(Willpower));
        // Exceptional Attribute raises this attribute's cap by 1
        const attributeCap = AttributeMax.current + exceptionalAttributeBonus(props.currentCharacter, attribute);
        if(value > attributeCap){
            value = attributeCap;
        }
        // At least 1 point, and at least 1 after racial modifiers (SR3 p. 55)
        const minimum = minAttributePoints(props.currentCharacter, attribute, props.Edition);
        value = parseInt(value, 10);
        if(isNaN(value) || value < minimum){
            value = minimum;
        }

        // Spend no more than the Attribute points the priority (or Building Points) gives
        const pointsLeft = parseInt(props.currentCharacter.maxAttributePoints) - parseInt(AttributeSum);
        const current = parseInt(attributesArray[attribute]) || 0;
        if(value > current && value - current > pointsLeft){
            value = current + Math.max(0, pointsLeft);
            if(value === current){
                return;
            }
        }
        switch (attribute) {
            case 'Body':
                setBody(value);
            break;
            case 'Quickness':
                setQuickness(value);
            break;
            case 'Strength':
                setStrength(value);
            break;
            case 'Charisma':
                setCharisma(value);
                break;
            case 'Intelligence':
                setIntelligence(value);
                break;
            case 'Willpower':
                setWillpower(value);
                break;
            default:
                break;
       }
       props.ChangeAttributes(attribute,value);
    }

    const edgeBonuses = getEdgeAttributeBonuses(props.currentCharacter);

    // Current Essence after cyberware, and the character's Magic attribute
    const Essence = calcEssence(props.currentCharacter.cyberware);
    // Muscle replacement and move-by-wire Quickness doesn't raise Reaction (SR3 p. 301, M&M p. 30).
    const noReactionQuickness = props.Edition === 'SR3' ? reactionExcludedQuickness(props.currentCharacter.cyberware) : 0;
    // Bioware Attribute bonuses are natural and unaugmented (M&M p. 77; SR3 only). The stored
    // cyberAttributeBonuses include them, so totals stay the same; they are shown in their own column.
    const bioNatural = props.Edition === 'SR3' ? biowareAttributeBonuses(props.currentCharacter.bioware) : null;
    const bioCell = (attr) => bioNatural ? <td title="Bioware counts as natural, unaugmented Attributes (M&M p. 77)">{attr ? (bioNatural[attr] ?? '') : 'N/A'}</td> : null;
    const cyberOnly = (attr) => parseInt(props.currentCharacter.cyberAttributeBonuses[attr]) - (bioNatural?.[attr] ?? 0);
    const Magic = parseInt(props.currentCharacter.attributes?.Magic) || 0;
    // Bioware lowers the Magic Rating used in play (not Magic itself)
    const bioIndex = calcBioIndex(props.currentCharacter.bioware);
    const EffectiveMagic = effectiveMagic(Magic, bioIndex, { essence: Essence, edition: props.Edition });

    const displayChargenPointsLeft = () => {

        if(props.currentCharacter.step === 'chargen'){
            return (
                <div>Attribute Points Left: {parseInt(props.currentCharacter.maxAttributePoints)-Body-Quickness-Strength-Charisma-Intelligence-Willpower}</div>
            )
        }
    }

    // Minimums above 1 while creating a character; Attributes below 1 on one that is already finalized.
    const displayMinimums = () => {
        if(props.Edition !== 'SR3'){
            return;
        }
        const points = {Body, Quickness, Strength, Charisma, Intelligence, Willpower};
        const minimum = (a) => minAttributePoints(props.currentCharacter, a, props.Edition);
        if(props.currentCharacter.step === 'chargen'){
            const raised = SR3_ATTRIBUTES.filter((a) => minimum(a) > 1);
            return raised.length > 0 && (
                <div style={{ fontSize: '0.85em', color: '#666' }}>
                    Minimum points to stay at 1 or more after racial modifiers (SR3 p. 55): {raised.map((a) => `${a} ${minimum(a)}`).join(', ')}
                </div>
            );
        }
        const tooLow = SR3_ATTRIBUTES.filter((a) => !(parseInt(points[a], 10) >= minimum(a)));
        return tooLow.length > 0 && (
            <div style={{ color: '#a00' }}>
                Below 1 after racial modifiers, which SR3 p. 55 doesn't allow: {tooLow.join(', ')}. This character was finalized before the app checked for it.
            </div>
        );
    }

    const lockAttributes = () => {
        if(props.currentCharacter.step === 'chargen'){
            return false;
        }else{
            return true;
        }
    }

    const displayImproveAttribute = (where, attribute) =>{
        if(props.currentCharacter.step === 'finalized'){
            if (where === 'header'){
                return (<th>Action</th>);
            }else if(where === 'body'){
                return (<td><Button variant="contained" color="primary" onClick={() => { increaseAttribute(attribute) } }>Increase {attribute}</Button></td>);
            }else if(where === 'empty'){
                return (<td></td>)
            }else{
                return;
            }
        }else{
            return;
        }
    }

    const [increaseAttributeTarget, setIncreaseAttributeTarget] = useState('Body');

    const increaseAttribute = (attribute) => {
        setIncreaseAttributeTarget(attribute);
        handleOpen();
        return;
    }

    const increaseAttributeConfirm = () => {
        let karmaCost = calcIncreaseAttributeTarget();
        if (karmaCost === null) {
            handleClose();
            return;
        }
        let AttributeStart = props.currentCharacter.attributes[increaseAttributeTarget];
        let AttributeFinal = props.currentCharacter.attributes[increaseAttributeTarget] += 1
        props.currentCharacter.attributes[increaseAttributeTarget] = AttributeFinal
        switch(increaseAttributeTarget){
            case "Strength":
                setStrength(AttributeFinal);
            break;
            case "Quickness":
                setQuickness(AttributeFinal);
            break;
            case "Body":
                setBody(AttributeFinal);
            break;
            case "Charisma":
                setCharisma(AttributeFinal);
            break;
            case "Intelligence":
                setIntelligence(AttributeFinal);
            break;
            case "Willpower":
                setWillpower(AttributeFinal);
            break;
            default:
                break;
        }

        //Fire off Karma Spending Log
        const event = new Date();
        let improvementLog = {
            "Type": 'IncreaseAttribute',
            "Date": event.getTime(),
            "Amount": (karmaCost*-1),
            "Notes":  "Increased "+increaseAttributeTarget+" from "+AttributeStart+ " to "+AttributeFinal+" for "+karmaCost +" Karma."
        }
        props.onSpendKarma(karmaCost);
        props.onChangeLog([...props.Log, improvementLog]);
        handleClose();
    }

    // Racial Modified Limit and Attribute Maximum for an attribute, after Exceptional Attribute.
    const attributeLimits = (attribute) => {
        const exceptional = exceptionalAttributeBonus(props.currentCharacter, attribute);
        if (props.Edition === 'SR3') {
            // Uses the metavariant's modifiers when one is chosen (SRComp pp. 17, 37-43)
            return sr3RacialLimit(effectiveRaceKey(props.currentCharacter), attribute, exceptional);
        }
        const base = KarmaCosts[props.Edition]['racialLimits'][props.currentCharacter.race][attribute];
        return { limit: base['limit'] + exceptional, max: base['max'] + exceptional };
    }

    const calcIncreaseAttributeTarget = () => {
        if (props.Edition === 'SR3') {
            // SR3 p. 244: 2 x new rating up to the limit, 3 x new rating above it, never past the maximum
            return sr3AttributeKarmaCost(props.currentCharacter.attributes[increaseAttributeTarget], attributeLimits(increaseAttributeTarget));
        }
        const baseLimits = KarmaCosts[props.Edition]['racialLimits'][props.currentCharacter.race][increaseAttributeTarget];
        // Exceptional Attribute raises the Racial Modified Limit and maximum by 1
        const exceptional = exceptionalAttributeBonus(props.currentCharacter, increaseAttributeTarget);
        let attributeCost = { limit: baseLimits['limit'] + exceptional, max: baseLimits['max'] + exceptional };
        if(props.currentCharacter.attributes[increaseAttributeTarget] >= attributeCost['limit'] && props.currentCharacter.attributes[increaseAttributeTarget] <= attributeCost['max']){
            return (props.currentCharacter.attributes[increaseAttributeTarget]+1) * KarmaCosts[props.Edition].costs.overLimit;
        }else if(props.currentCharacter.attributes[increaseAttributeTarget] < attributeCost['limit'] ){

            return (props.currentCharacter.attributes[increaseAttributeTarget]+1) * KarmaCosts[props.Edition].costs.underLimit;
        }else{
            return "1";
        }
    }

    return (
        <div>
            <Modal
              open={open}
              onClose={handleClose}
              aria-labelledby="modal-modal-title"
              aria-describedby="modal-modal-description"
            >
                <Box sx={style}>
                    <p>Are you sure you want to increase {increaseAttributeTarget}?</p>
                    {calcIncreaseAttributeTarget() === null ? (
                        <p>{increaseAttributeTarget} is already at its Attribute Maximum ({attributeLimits(increaseAttributeTarget).max}).</p>
                    ) : (
                        <>
                            <p>It will cost you {calcIncreaseAttributeTarget()} karma.</p>
                            <Button variant="contained" color="primary" onClick={increaseAttributeConfirm}>Are you sure?</Button>
                        </>
                    )}
                    <hr></hr>
                    <Button onClick={handleClose}>Close</Button>
                </Box>
            </Modal>
            { displayChargenPointsLeft() }
            { displayMinimums() }
            <table>
                <thead>
                    <tr>
                        <th>Attribute</th>
                        <th>Value</th>
                        {displayImproveAttribute('header',false)}
                        <th>Racial Modifier</th>
                        {bioNatural && <th>Bioware (natural)</th>}
                        <th>Cybered Bonus</th>
                        <th>Magical Bonus</th>
                        <th>Edge Bonus</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Body</td>
                        <td><input type='number' name="Body" value={Body} onChange={handleChangeAttribute} disabled={lockAttributes()} /></td>
                        {displayImproveAttribute('body','Body')}
                        <td>{props.currentCharacter.raceBonuses['Body']}</td>
                        {bioCell('Body')}<td>{cyberOnly('Body')}</td>
                        <td>{parseInt(props.currentCharacter.magicalAttributeBonuses['Body'])}</td>
                        <td>{edgeBonuses['Body'] ?? 0}</td>
                        <td>{parseInt(Body)+parseInt(props.currentCharacter.raceBonuses['Body'])+parseInt(props.currentCharacter.cyberAttributeBonuses['Body'])+parseInt(props.currentCharacter.magicalAttributeBonuses['Body'])+(edgeBonuses['Body'] ?? 0)}</td>
                    </tr>
                    <tr>
                        <td>Quickness</td>
                        <td><input type='number' name="Quickness" value={Quickness} onChange={handleChangeAttribute} disabled={lockAttributes()}  /></td>
                        {displayImproveAttribute('body','Quickness')}
                        <td>{props.currentCharacter.raceBonuses['Quickness']}</td>
                        {bioCell('Quickness')}<td>{cyberOnly('Quickness')}</td>
                        <td>{parseInt(props.currentCharacter.magicalAttributeBonuses['Quickness'])}</td>
                        <td>{edgeBonuses['Quickness'] ?? 0}</td>
                        <td>{parseInt(Quickness)+parseInt(props.currentCharacter.raceBonuses['Quickness'])+parseInt(props.currentCharacter.cyberAttributeBonuses['Quickness'])+parseInt(props.currentCharacter.magicalAttributeBonuses['Quickness'])+(edgeBonuses['Quickness'] ?? 0)}</td>
                    </tr>
                    <tr>
                        <td>Strength</td>
                        <td><input type='number' name="Strength" value={Strength} onChange={handleChangeAttribute} disabled={lockAttributes()}  /></td>
                        {displayImproveAttribute('body','Strength')}
                        <td>{props.currentCharacter.raceBonuses['Strength']}</td>
                        {bioCell('Strength')}<td>{cyberOnly('Strength')}</td>
                        <td>{parseInt(props.currentCharacter.magicalAttributeBonuses['Strength'])}</td>
                        <td>{edgeBonuses['Strength'] ?? 0}</td>
                        <td>{parseInt(Strength)+parseInt(props.currentCharacter.raceBonuses['Strength'])+parseInt(props.currentCharacter.cyberAttributeBonuses['Strength'])+parseInt(props.currentCharacter.magicalAttributeBonuses['Strength'])+(edgeBonuses['Strength'] ?? 0)}</td>
                    </tr>
                    <tr>
                        <td>Charisma</td>
                        <td><input type='number' name="Charisma" value={Charisma} onChange={handleChangeAttribute} disabled={lockAttributes()}  /></td>
                        {displayImproveAttribute('body','Charisma')}
                        <td>{props.currentCharacter.raceBonuses['Charisma']}</td>
                        {bioCell('Charisma')}<td>{cyberOnly('Charisma')}</td>
                        <td>{parseInt(props.currentCharacter.magicalAttributeBonuses['Charisma'])}</td>
                        <td>{edgeBonuses['Charisma'] ?? 0}</td>
                        <td>{parseInt(Charisma)+parseInt(props.currentCharacter.raceBonuses['Charisma'])+parseInt(props.currentCharacter.cyberAttributeBonuses['Charisma'])+parseInt(props.currentCharacter.magicalAttributeBonuses['Charisma'])+(edgeBonuses['Charisma'] ?? 0)}</td>
                    </tr>
                    <tr>
                        <td>Intelligence</td>
                        <td><input type='number' name="Intelligence" value={Intelligence} onChange={handleChangeAttribute} disabled={lockAttributes()}  /></td>
                        {displayImproveAttribute('body','Intelligence')}
                        <td>{props.currentCharacter.raceBonuses['Intelligence']}</td>
                        {bioCell('Intelligence')}<td>{cyberOnly('Intelligence')}</td>
                        <td>{parseInt(props.currentCharacter.magicalAttributeBonuses['Intelligence'])}</td>
                        <td>{edgeBonuses['Intelligence'] ?? 0}</td>
                        <td>{parseInt(Intelligence)+parseInt(props.currentCharacter.raceBonuses['Intelligence'])+parseInt(props.currentCharacter.cyberAttributeBonuses['Intelligence'])+parseInt(props.currentCharacter.magicalAttributeBonuses['Intelligence'])+(edgeBonuses['Intelligence'] ?? 0)}</td>
                    </tr>
                    <tr>
                        <td>Willpower</td>
                        <td><input type='number' name="Willpower" value={Willpower} onChange={handleChangeAttribute} disabled={lockAttributes()} /></td>
                        {displayImproveAttribute('body','Willpower')}
                        <td>{props.currentCharacter.raceBonuses['Willpower']}</td>
                        {bioCell('Willpower')}<td>{cyberOnly('Willpower')}</td>
                        <td>{parseInt(props.currentCharacter.magicalAttributeBonuses['Willpower'])}</td>
                        <td>{edgeBonuses['Willpower'] ?? 0}</td>
                        <td>{parseInt(Willpower)+parseInt(props.currentCharacter.raceBonuses['Willpower'])+parseInt(props.currentCharacter.cyberAttributeBonuses['Willpower'])+parseInt(props.currentCharacter.magicalAttributeBonuses['Willpower'])+(edgeBonuses['Willpower'] ?? 0)}</td>
                    </tr>
                    <tr>
                        <td>Essence</td>
                        <td>{Essence}</td>
                        {displayImproveAttribute('empty',false)}
                        <td>N/A</td>
                        {bioCell(null)}
                        <td>N/A</td>
                        <td>N/A</td>
                        <td>N/A</td>
                        <td>{Essence}</td>
                    </tr>
                    <tr>
                        <td>Magic</td>
                        <td>{Magic}</td>
                        {displayImproveAttribute('empty',false)}
                        <td>N/A</td>
                        {bioCell(null)}
                        <td>N/A</td>
                        <td>N/A</td>
                        <td>N/A</td>
                        <td>
                            {EffectiveMagic}
                            {EffectiveMagic !== Magic && (
                                <div style={{ fontSize: '0.75em', color: '#a00' }}>Bioware: Bio Index {bioIndex}</div>
                            )}
                        </td>
                    </tr>
                    <tr>
                        <td>Reaction:</td>
                        <td>{Math.floor((parseInt(Quickness)+parseInt(props.currentCharacter.raceBonuses['Quickness'])+(edgeBonuses['Quickness'] ?? 0)+parseInt(Intelligence)+parseInt(props.currentCharacter.raceBonuses['Intelligence'])+(edgeBonuses['Intelligence'] ?? 0))/2)}</td>
                        {displayImproveAttribute('empty',false)}
                        <td>{props.currentCharacter.raceBonuses['Reaction']}</td>
                        {bioCell('Reaction')}<td>{cyberOnly('Reaction')}</td>
                        <td>{parseInt(props.currentCharacter.magicalAttributeBonuses['Reaction'])}</td>
                        <td></td>
                        <td>{Math.floor(
                                        (parseInt(Quickness)+
                                        parseInt(props.currentCharacter.raceBonuses['Quickness'])+
                                        parseInt(props.currentCharacter.cyberAttributeBonuses['Quickness'])-
                                        noReactionQuickness+
                                        parseInt(props.currentCharacter.magicalAttributeBonuses['Quickness'])+
                                        parseInt(Intelligence)+
                                        parseInt(props.currentCharacter.raceBonuses['Intelligence'])+
                                        parseInt(props.currentCharacter.cyberAttributeBonuses['Intelligence'])+
                                        parseInt(props.currentCharacter.magicalAttributeBonuses['Intelligence'])+
                                        (edgeBonuses['Quickness'] ?? 0)+
                                        (edgeBonuses['Intelligence'] ?? 0))
                                    /2)+
                                        parseInt(props.currentCharacter.cyberAttributeBonuses['Reaction'])+
                                        parseInt(props.currentCharacter.magicalAttributeBonuses['Reaction'])}
                            {noReactionQuickness > 0 && (
                                <div style={{ fontSize: '0.75em', color: '#666' }}>Muscle replacement / move-by-wire Quickness (+{noReactionQuickness}) doesn't count (SR3 p. 301, M&M p. 30)</div>
                            )}</td>
                    </tr>
                    <tr>
                        <td>Initative:</td>
                        <td>{Initative}d6</td>
                        {displayImproveAttribute('empty',false)}
                        <td>{props.currentCharacter.raceBonuses['Initative']}</td>
                        {bioCell('Initative')}<td>{cyberOnly('Initative')}</td>
                        <td>{parseInt(props.currentCharacter.magicalAttributeBonuses['Initative'])}</td>
                        <td></td>
                        <td>{parseInt(Initative)+parseInt(props.currentCharacter.cyberAttributeBonuses['Initative'])+parseInt(props.currentCharacter.magicalAttributeBonuses['Initative'])}d6</td>
                    </tr>
                </tbody>
            </table>
        </div>
    )

}