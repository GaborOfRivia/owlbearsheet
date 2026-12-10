import { describe, expect, it } from "vitest";
import { defaultCharacter, type Character } from "./character";
import {
  adjustSpellSlot,
  canCastClericSpell,
  clericCantripLimit,
  clericClassLevel,
  clericDomainSpellIds,
  clericPreparationLimit,
  maximumSpellLevelForCaster,
  isClericSpell,
  lowestAvailableSlot,
  preparedClericSpells,
  selectedClericCantrips,
  toggleClericSpell,
} from "./cleric-spellbook";
import { SRD_CONTENT } from "./rules";
import { spellRollOptionFormulaAtLevel, spellTargetCountAtLevel, type DerivedSpellSlot } from "./engine";

const clericSpells = SRD_CONTENT.spells.filter((spell) => spell.source === "PHB2024" && isClericSpell(spell));
const cantrips = clericSpells.filter((spell) => spell.level === 0);
const firstLevelSpells = clericSpells.filter((spell) => spell.level === 1);

function makeCleric(level = 1, wisdom = 16): Character {
  const character = defaultCharacter();
  return {
    ...character,
    classId: "cleric",
    level,
    classLevels: [{ classId: "cleric", level }],
    abilities: { ...character.abilities, wis: wisdom },
    spellIds: [],
    preparedSpellIds: [],
  };
}

const slot = (id: string, level: number, current: number, max = current, casterType: "spell" | "pact" = "spell"): DerivedSpellSlot => ({
  id,
  level,
  current,
  max,
  casterType,
  recharge: casterType === "pact" ? "short" : "long",
});

describe("Class-level spell access", () => {
  it("uses the full-caster spell progression", () => {
    expect([1, 2, 3, 5, 9, 11, 17, 20].map((level) => maximumSpellLevelForCaster("full", level)))
      .toEqual([1, 1, 2, 3, 5, 6, 9, 9]);
  });

  it("uses the half-caster spell progression independently of total character level", () => {
    expect([1, 2, 4, 5, 8, 9, 13, 17, 20].map((level) => maximumSpellLevelForCaster("half", level)))
      .toEqual([0, 1, 1, 2, 2, 3, 4, 5, 5]);
  });

  it("uses the third-caster and Pact Magic progressions", () => {
    expect([2, 3, 6, 7, 12, 13, 18, 19].map((level) => maximumSpellLevelForCaster("third", level)))
      .toEqual([0, 1, 1, 2, 2, 3, 3, 4]);
    expect([1, 2, 3, 5, 7, 9, 20].map((level) => maximumSpellLevelForCaster("pact", level)))
      .toEqual([1, 1, 2, 3, 4, 5, 5]);
  });

  it("does not grant spell access to non-casters or level-zero classes", () => {
    expect(maximumSpellLevelForCaster("none", 20)).toBe(0);
    expect(maximumSpellLevelForCaster("full", 0)).toBe(0);
    expect(maximumSpellLevelForCaster("full", 25)).toBe(9);
  });
});

describe("Cleric spellbook rules", () => {
  it("recognizes the PHB 2024 Cleric ritual spell list", () => {
    expect(clericSpells.filter((spell) => spell.ritual).map((spell) => spell.id).sort()).toEqual([
      "augury",
      "commune",
      "detect-magic",
      "detect-poison-and-disease",
      "divination",
      "feign-death",
      "forbiddance",
      "gentle-repose",
      "meld-into-stone",
      "purify-food-and-drink",
      "silence",
      "water-walk",
    ]);
  });

  it("recognizes all 117 PHB 2024 Cleric spells, excluding domain-only additions", () => {
    expect(clericSpells).toHaveLength(117);
    expect(clericSpells.every(isClericSpell)).toBe(true);
  });

  it("uses the Cleric class level in multiclass characters", () => {
    const character = makeCleric(5);
    expect(clericClassLevel({
      ...character,
      classId: "fighter",
      level: 7,
      classLevels: [{ classId: "fighter", level: 4 }, { classId: "cleric", level: 3 }],
    })).toBe(3);
  });

  it("uses the character level as a fallback when classLevels are absent", () => {
    const character = makeCleric(5);
    expect(clericClassLevel({ ...character, classLevels: [] })).toBe(5);
  });

  it("enforces the Cleric cantrip progression", () => {
    expect([1, 3, 4, 9, 10, 20].map(clericCantripLimit)).toEqual([3, 3, 4, 4, 5, 5]);
  });

  it("limits cantrip selection and allows removal", () => {
    const spells = cantrips.slice(0, 4);
    let character = makeCleric(1);
    for (const spell of spells.slice(0, 3)) character = toggleClericSpell(character, spell, spells);
    expect(selectedClericCantrips(character, spells)).toHaveLength(3);
    expect(canCastClericSpell(character, spells[0]!)).toBe(true);
    const blocked = toggleClericSpell(character, spells[3]!, spells);
    expect(blocked.spellIds).toEqual(character.spellIds);
    character = toggleClericSpell(character, spells[0]!, spells);
    expect(selectedClericCantrips(character, spells)).toHaveLength(2);
  });

  it("unlocks Trickery Domain spells at the exact 2024 PHB Cleric levels", () => {
    const character = makeCleric(3);
    const atLevel = (level: number) => clericDomainSpellIds({
      ...character,
      level,
      classLevels: [{ classId: "cleric", level }],
      subclasses: { cleric: "trickery-domain" },
    });
    expect(atLevel(2)).toEqual([]);
    expect(atLevel(3).sort()).toEqual([
      "charm-person", "disguise-self", "invisibility", "pass-without-trace",
    ].sort());
    expect(atLevel(4)).toHaveLength(4);
    expect(atLevel(5).sort()).toEqual([
      "charm-person", "disguise-self", "invisibility", "pass-without-trace",
      "hypnotic-pattern", "nondetection",
    ].sort());
    expect(atLevel(7)).toContain("confusion");
    expect(atLevel(7)).toContain("dimension-door");
    expect(atLevel(9)).toContain("dominate-person");
    expect(atLevel(9)).toContain("modify-memory");
    expect(atLevel(20)).toHaveLength(10);
  });

  it("contains every always-prepared spell from all four Cleric domains", () => {
    const allDomainIds = ["life-domain", "light-domain", "trickery-domain", "war-domain"].flatMap((domain) =>
      clericDomainSpellIds({ ...makeCleric(20), subclasses: { cleric: domain } }),
    );
    const spellIds = new Set(SRD_CONTENT.spells.map((spell) => spell.id));
    expect(allDomainIds.filter((id) => !spellIds.has(id))).toEqual([]);
  });


  it("models Animate Dead upcasting and documents non-linear Cleric spell upcasts", () => {
    const animateDead = SRD_CONTENT.spells.find((spell) => spell.id === "animate-dead");
    const createWater = SRD_CONTENT.spells.find((spell) => spell.id === "create-or-destroy-water");
    const dispelMagic = SRD_CONTENT.spells.find((spell) => spell.id === "dispel-magic");

    expect(animateDead?.targetUpcast).toEqual({
      additionalTargetsPerLevel: 2,
      startsAtLevel: 3,
    });
    expect(animateDead?.description).toContain("további két élőhalottat");
    expect(createWater?.description).toContain("további 10 gallonnal");
    expect(createWater?.description).toContain("5 lábbal");
    expect(dispelMagic?.description).toContain("automatikusan véget vetsz");
    expect(dispelMagic?.description).toContain("DC 10");
  });


  it("models Aid hit point scaling and Bane target scaling", () => {
    const aid = SRD_CONTENT.spells.find((spell) => spell.id === "aid");
    const bane = SRD_CONTENT.spells.find((spell) => spell.id === "bane");

    expect(aid?.upcast).toEqual({ formulaPerLevel: "5", startsAtLevel: 2 });
    expect(aid?.description).toContain("további 5-tel");
    expect(bane?.targetUpcast).toEqual({ additionalTargetsPerLevel: 1, startsAtLevel: 1 });
    expect(bane?.description).toContain("egy további lényt");
  });

  it("models Hold Monster target scaling and Wall of Fire damage scaling", () => {
    const holdMonster = SRD_CONTENT.spells.find((spell) => spell.id === "hold-monster");
    const wallOfFire = SRD_CONTENT.spells.find((spell) => spell.id === "wall-of-fire");

    expect(holdMonster?.targetUpcast).toEqual({
      additionalTargetsPerLevel: 1,
      startsAtLevel: 5,
    });
    expect(wallOfFire?.upcast).toEqual({
      formulaPerLevel: "1d8",
      startsAtLevel: 4,
    });
  });


  it("models Enhance Ability target scaling and preserves other Cleric upcast rules", () => {
    const enhanceAbility = SRD_CONTENT.spells.find((spell) => spell.id === "enhance-ability");
    const blindnessDeafness = SRD_CONTENT.spells.find((spell) => spell.id === "blindness-deafness");
    const spiritualWeapon = SRD_CONTENT.spells.find((spell) => spell.id === "spiritual-weapon");
    const magicWeapon = SRD_CONTENT.spells.find((spell) => spell.id === "magic-weapon");

    expect(enhanceAbility?.targetUpcast).toEqual({
      additionalTargetsPerLevel: 1,
      startsAtLevel: 2,
    });
    expect(blindnessDeafness?.targetUpcast).toEqual({
      additionalTargetsPerLevel: 1,
      startsAtLevel: 2,
    });
    expect(spiritualWeapon?.upcast).toEqual({
      formulaPerLevel: "1d8",
      startsAtLevel: 2,
    });
    expect(magicWeapon?.description).toContain("3–5. szintű varázslathely");
    expect(magicWeapon?.description).toContain("6. vagy magasabb szintű varázslathely");
  });

  it("covers Cleric healing and damage spell upcast scaling", () => {
    const expected = [
      ["cure-wounds", "2d8", 1],
      ["healing-word", "2d4", 1],
      ["guiding-bolt", "1d6", 1],
      ["inflict-wounds", "1d10", 1],
      ["mass-healing-word", "1d4", 3],
      ["mass-cure-wounds", "1d8", 5],
    ] as const;

    for (const [id, formulaPerLevel, startsAtLevel] of expected) {
      const spell = SRD_CONTENT.spells.find((entry) => entry.id === id);
      expect(spell?.upcast).toEqual({ formulaPerLevel, startsAtLevel });
    }
  });

  it("scales both Conjure Celestial light options with higher-level slots", () => {
    const spell = SRD_CONTENT.spells.find((entry) => entry.id === "conjure-celestial");

    expect(spell?.rollOptions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "healing-light",
          upcast: { formulaPerLevel: "1d12", startsAtLevel: 7 },
        }),
        expect.objectContaining({
          id: "searing-light",
          upcast: { formulaPerLevel: "1d12", startsAtLevel: 7 },
        }),
      ]),
    );
  });

  it("uses the 2024 PHB Cleric Features table for prepared spell limits", () => {
    expect(Array.from({ length: 20 }, (_, index) => clericPreparationLimit(index + 1))).toEqual([
      4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22,
    ]);
    expect(clericPreparationLimit(0)).toBe(0);
  });

  it("enforces preparation limits and maximum spell level", () => {
    const character = makeCleric(1, 8);
    const spells = firstLevelSpells.slice(0, 5);
    let selected = character;
    for (const spell of spells.slice(0, 4)) selected = toggleClericSpell(selected, spell, spells);
    expect(preparedClericSpells(selected, spells)).toHaveLength(4);
    expect(canCastClericSpell(selected, spells[0]!)).toBe(true);
    expect(toggleClericSpell(selected, spells[4]!, spells).preparedSpellIds).toEqual(selected.preparedSpellIds);
    const higherLevel = clericSpells.find((spell) => spell.level === 2)!;
    expect(toggleClericSpell(character, higherLevel, clericSpells).preparedSpellIds).toEqual([]);
  });

  it("keeps automatic domain spells prepared and outside the manual limit", () => {
    const character = makeCleric(1);
    const automatic = firstLevelSpells[0]!;
    const manuallyPrepared = firstLevelSpells[1]!;
    const selected = toggleClericSpell(character, manuallyPrepared, firstLevelSpells, [automatic.id]);
    expect(canCastClericSpell(selected, automatic, [automatic.id])).toBe(true);
    expect(toggleClericSpell(selected, automatic, firstLevelSpells, [automatic.id])).toBe(selected);
    expect(preparedClericSpells(selected, firstLevelSpells, [automatic.id])).toEqual([manuallyPrepared.id]);
  });

  it("tracks spell slot use and restoration within bounds", () => {
    const spellSlot = slot("spell-slot-1", 1, 2, 4);
    const spent = adjustSpellSlot(makeCleric(), spellSlot, -1);
    expect(spent.resources?.spellSlots?.[spellSlot.id]).toBe(3);
    const restored = adjustSpellSlot(spent, spellSlot, 10);
    expect(restored.resources?.spellSlots?.[spellSlot.id]).toBe(4);
    const unchanged = adjustSpellSlot(restored, spellSlot, -10);
    expect(unchanged.resources?.spellSlots?.[spellSlot.id]).toBe(0);
  });

  it("chooses the lowest eligible unreserved spell slot", () => {
    const slots = [slot("spell-slot-3", 3, 1), slot("spell-slot-1", 1, 1), slot("pact-slot", 2, 1, 2, "pact")];
    expect(lowestAvailableSlot(slots, 1)?.id).toBe("spell-slot-1");
    expect(lowestAvailableSlot(slots, 1, new Set(["spell-slot-1"]))?.id).toBe("pact-slot");
    expect(lowestAvailableSlot(slots, 4)).toBeUndefined();
  });

  it("models both Spirit Guardians damage modes and their higher-slot scaling", () => {
    const spell = SRD_CONTENT.spells.find((entry) => entry.id === "spirit-guardians")!;
    const radiant = spell.rollOptions!.find((option) => option.id === "radiant")!;
    const necrotic = spell.rollOptions!.find((option) => option.id === "necrotic")!;

    expect(spellRollOptionFormulaAtLevel(radiant, 5)).toBe("3d8");
    expect(spellRollOptionFormulaAtLevel(radiant, 6)).toBe("3d8+1d8");
    expect(spellRollOptionFormulaAtLevel(necrotic, 5)).toBe("5d8");
    expect(spellRollOptionFormulaAtLevel(necrotic, 6)).toBe("5d8+1d8");
  });

  it("models Banishment's additional targets and keeps Scorching Ray's extra rays distinct", () => {
    const banishment = SRD_CONTENT.spells.find((spell) => spell.id === "banishment")!;
    const scorchingRay = SRD_CONTENT.spells.find((spell) => spell.id === "scorching-ray")!;

    expect(banishment.targetUpcast).toEqual({ additionalTargetsPerLevel: 1, startsAtLevel: 4 });
    expect(spellTargetCountAtLevel(banishment, 4, 1)).toBe(1);
    expect(spellTargetCountAtLevel(banishment, 5, 1)).toBe(2);
    expect(scorchingRay.targetUpcast).toBeUndefined();
    expect(scorchingRay.description).toContain("egy további sugarat");
  });

  it("documents non-linear Cleric spell slot effects from the 2024 PHB", () => {
    const water = SRD_CONTENT.spells.find((spell) => spell.id === "create-or-destroy-water");
    const curse = SRD_CONTENT.spells.find((spell) => spell.id === "bestow-curse");
    const undead = SRD_CONTENT.spells.find((spell) => spell.id === "create-undead");
    const flameStrike = SRD_CONTENT.spells.find((spell) => spell.id === "flame-strike");

    expect(water?.description).toContain("50 láb oldalhosszúságú kockában");
    expect(curse?.description).toContain("9. szintű hely esetén pedig eloszlatásig");
    expect(undead?.description).toContain("6 Ghoul");
    expect(flameStrike?.description).toContain("a sugárzó sebzés egyaránt 1d6-tal nő");
  });

  it("applies Cleric target upcasts immediately above each spell's base level", () => {
    const bane = SRD_CONTENT.spells.find((spell) => spell.id === "bane")!;
    const animateDead = SRD_CONTENT.spells.find((spell) => spell.id === "animate-dead")!;
    const holdMonster = SRD_CONTENT.spells.find((spell) => spell.id === "hold-monster")!;

    expect(spellTargetCountAtLevel(bane, 1, 3)).toBe(3);
    expect(spellTargetCountAtLevel(bane, 2, 3)).toBe(4);
    expect(spellTargetCountAtLevel(animateDead, 3, 3)).toBe(3);
    expect(spellTargetCountAtLevel(animateDead, 4, 3)).toBe(5);
    expect(spellTargetCountAtLevel(holdMonster, 5, 1)).toBe(1);
    expect(spellTargetCountAtLevel(holdMonster, 6, 1)).toBe(2);
  });

  it("models Bless and Command additional targets above 1st level", () => {
    for (const id of ["bless", "command"]) {
      const spell = SRD_CONTENT.spells.find((entry) => entry.id === id);
      expect(spell?.targetUpcast).toEqual({ additionalTargetsPerLevel: 1, startsAtLevel: 1 });
    }
  });

  it("models Trickery Domain target scaling and Confusion radius scaling", () => {
    const charmPerson = SRD_CONTENT.spells.find((spell) => spell.id === "charm-person")!;
    const invisibility = SRD_CONTENT.spells.find((spell) => spell.id === "invisibility")!;
    const confusion = SRD_CONTENT.spells.find((spell) => spell.id === "confusion")!;

    expect(charmPerson.targetUpcast).toEqual({ additionalTargetsPerLevel: 1, startsAtLevel: 1 });
    expect(spellTargetCountAtLevel(charmPerson, 1, 1)).toBe(1);
    expect(spellTargetCountAtLevel(charmPerson, 2, 1)).toBe(2);
    expect(invisibility.targetUpcast).toEqual({ additionalTargetsPerLevel: 1, startsAtLevel: 2 });
    expect(spellTargetCountAtLevel(invisibility, 2, 1)).toBe(1);
    expect(spellTargetCountAtLevel(invisibility, 3, 1)).toBe(2);
    expect(confusion.description).toContain("Minden, a 4. szint feletti varázslathelyszint után");
    expect(confusion.description).not.toContain("A 5. szintű vagy magasabb varázslathely");
  });

  it("preserves Prayer of Healing, Mass Cure Wounds, and Summon Celestial upcast metadata", () => {
    const prayer = SRD_CONTENT.spells.find((spell) => spell.id === "prayer-of-healing");
    const massCure = SRD_CONTENT.spells.find((spell) => spell.id === "mass-cure-wounds");
    const celestial = SRD_CONTENT.spells.find((spell) => spell.id === "summon-celestial");

    expect(prayer?.upcast).toEqual({ formulaPerLevel: "1d8", startsAtLevel: 2 });
    expect(massCure?.upcast).toEqual({ formulaPerLevel: "1d8", startsAtLevel: 5 });
    expect(celestial?.upcast).toEqual({ formulaPerLevel: "1", startsAtLevel: 5 });
  });

  it("documents Glyph of Warding's higher-slot damage and stored-spell level", () => {
    const glyph = SRD_CONTENT.spells.find((spell) => spell.id === "glyph-of-warding")!;

    expect(glyph.description).toContain("minden 5. szint feletti hely esetén");
    expect(glyph.description).toContain("további 1d8-cal nő");
    expect(glyph.description).toContain("megegyezhet az Őrző rúnához használt varázslathely szintjével");
  });

  it("documents Geas's extended duration at 7th, 8th, and 9th-level slots", () => {
    const geas = SRD_CONTENT.spells.find((spell) => spell.id === "geas")!;

    expect(geas.duration).toBe("30 nap");
    expect(geas.description).toContain("7. vagy 8. szintű hellyel");
    expect(geas.description).toContain("565 napra nő");
    expect(geas.description).toContain("9. szintű hellyel addig tart");
    expect(geas.description).toContain("legfeljebb naponta egyszer");
  });


  it("documents every Create Undead option at 7th, 8th, and 9th-level slots", () => {
    const spell = SRD_CONTENT.spells.find((entry) => entry.id === "create-undead")!;

    expect(spell.level).toBe(6);
    expect(spell.description).toContain("7. szintű varázslathely használatakor legfeljebb 4 Ghoul");
    expect(spell.description).toContain("8. szintű hely esetén 5 Ghoul, vagy 2 Ghast vagy Wight");
    expect(spell.description).toContain("9. szintű hely esetén 6 Ghoul, 3 Ghast vagy Wight, illetve 2 Múmia");
  });

});
