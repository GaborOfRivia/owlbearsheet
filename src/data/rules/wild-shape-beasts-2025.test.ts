import { describe, expect, it } from "vitest";
import { WILD_SHAPE_BEASTS_2025 } from "@/data/rules/wild-shape-beasts-2025";
import { druidWildShapeLimits, validateWildShapeForm } from "@/lib/wild-shape";

describe("2025 Monster Manual Wild Shape catalogue", () => {
  it("contains unique Beast forms with usable core stat blocks", () => {
    expect(WILD_SHAPE_BEASTS_2025).toHaveLength(83);
    expect(new Set(WILD_SHAPE_BEASTS_2025.map((form) => form.id)).size).toBe(83);
    for (const form of WILD_SHAPE_BEASTS_2025) {
      expect(form.creatureType).toBe("Beast");
      expect(form.armorClass).toBeGreaterThan(0);
      expect(form.hitPoints).toBeGreaterThan(0);
      expect((form.attacks?.length ?? 0) + (form.actions?.length ?? 0)).toBeGreaterThan(0);
    }
  });

  it("filters forms by CR and flight rules at the current Druid level", () => {
    const levelTwo = druidWildShapeLimits(2);
    expect(validateWildShapeForm(WILD_SHAPE_BEASTS_2025.find((form) => form.id === "mm2025-baboon")!, levelTwo)).toBeNull();
    expect(validateWildShapeForm(WILD_SHAPE_BEASTS_2025.find((form) => form.id === "mm2025-blood-hawk")!, levelTwo)).toContain("druida 8. szintjétől");
    expect(validateWildShapeForm(WILD_SHAPE_BEASTS_2025.find((form) => form.id === "mm2025-brown-bear")!, levelTwo)).toContain("FP");
    expect(validateWildShapeForm(WILD_SHAPE_BEASTS_2025.find((form) => form.id === "mm2025-brown-bear")!, druidWildShapeLimits(8))).toBeNull();
    expect(validateWildShapeForm(WILD_SHAPE_BEASTS_2025.find((form) => form.id === "mm2025-archelon")!, druidWildShapeLimits(12, true))).toBeNull();
    expect(validateWildShapeForm(WILD_SHAPE_BEASTS_2025.find((form) => form.id === "mm2025-elephant")!, druidWildShapeLimits(12, true))).toBeNull();
    expect(validateWildShapeForm(WILD_SHAPE_BEASTS_2025.find((form) => form.id === "mm2025-elephant")!, druidWildShapeLimits(12))).toContain("FP");
    expect(validateWildShapeForm(WILD_SHAPE_BEASTS_2025.find((form) => form.id === "mm2025-eagle")!, levelTwo)).toContain("druida 8. szintjétől");
  });
});

describe("additional 2025 Monster Manual Beast forms", () => {
  it("preserves the boar charge effect and Brown Bear climbing speed", () => {
    const boar = form("mm2025-boar");
    expect(boar.actions).toEqual([]);
    expect(boar.attacks?.[0]).toMatchObject({
      damage: "1d6+1",
      effect: "Ha a célpont legfeljebb Közepes méretű, és a vaddisznó legalább 20 lábat egyenes vonalban mozgott felé közvetlenül a találat előtt, a célpont további 1d6 szúró sebzést szenved, és elesik.",
    });
    expect(form("mm2025-brown-bear").speeds).toMatchObject({ walk: 40, climb: 30 });
    expect(form("mm2025-cat").savingThrowBonuses).toMatchObject({ dex: 4 });
  });

  it("preserves the stat blocks for batch nine", () => {
    expect(form("mm2025-giant-scorpion")).toMatchObject({ challengeRating: "3", armorClass: 15, hitPoints: 52 });
    expect(form("mm2025-giant-seahorse")).toMatchObject({ challengeRating: "1/2", armorClass: 14, hitPoints: 16, speeds: { swim: 40 } });
    expect(form("mm2025-giant-shark")).toMatchObject({ challengeRating: "5", armorClass: 13, hitPoints: 92 });
    expect(form("mm2025-giant-spider")).toMatchObject({ challengeRating: "1", armorClass: 14, hitPoints: 26 });
    expect(form("mm2025-goat")).toMatchObject({ challengeRating: "0", armorClass: 10, hitPoints: 4 });
    expect(form("mm2025-hawk")).toMatchObject({ challengeRating: "0", armorClass: 13, hitPoints: 1 });
    expect(form("mm2025-jackal")).toMatchObject({ challengeRating: "0", armorClass: 12, hitPoints: 3 });
    expect(form("mm2025-lion")).toMatchObject({ challengeRating: "1", armorClass: 12, hitPoints: 22 });
    expect(form("mm2025-killer-whale")).toMatchObject({ challengeRating: "3", armorClass: 12, hitPoints: 90 });
    expect(form("mm2025-killer-whale").speeds).toMatchObject({ swim: 60 });
    expect(form("mm2025-lizard")).toMatchObject({ challengeRating: "0", armorClass: 10, hitPoints: 2 });
  });

  const form = (id: string) => WILD_SHAPE_BEASTS_2025.find((entry) => entry.id === id)!;

  it("preserves the stat blocks and attack data for the third batch", () => {
    expect(form("mm2025-giant-badger")).toMatchObject({ challengeRating: "1/4", armorClass: 13, hitPoints: 15, speeds: { walk: 30, burrow: 10 } });
    expect(form("mm2025-giant-boar")).toMatchObject({ challengeRating: "2", hitPoints: 42 });
    expect(form("mm2025-giant-centipede").attacks?.[0]).toMatchObject({ attackBonus: 4, damage: "1d4+2" });
    expect(form("mm2025-giant-constrictor-snake")).toMatchObject({ challengeRating: "2", hitPoints: 60 });
    expect(form("mm2025-giant-crab")).toMatchObject({ challengeRating: "1/8", armorClass: 15 });
    expect(form("mm2025-giant-crocodile")).toMatchObject({ challengeRating: "5", hitPoints: 85 });
    expect(form("mm2025-giant-frog")).toMatchObject({ challengeRating: "1/4", hitPoints: 18 });
    expect(form("mm2025-giant-goat")).toMatchObject({ challengeRating: "1/2", hitPoints: 19 });
    const frogSwallow = form("mm2025-giant-frog").actions?.join(" ") ?? "";
    expect(frogSwallow).toContain("nem használhatja a Harapás támadást");
    expect(frogSwallow).toContain("5 láb mozgással");
  });

  it("applies level, Circle of the Moon, and CR limits to new forms", () => {
    expect(validateWildShapeForm(form("mm2025-giant-crab"), druidWildShapeLimits(2))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-giant-goat"), druidWildShapeLimits(2))).toContain("FP");
    expect(validateWildShapeForm(form("mm2025-giant-goat"), druidWildShapeLimits(4))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-giant-boar"), druidWildShapeLimits(6, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-giant-boar"), druidWildShapeLimits(6))).toContain("FP");
    expect(validateWildShapeForm(form("mm2025-giant-crocodile"), druidWildShapeLimits(15, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-giant-crocodile"), druidWildShapeLimits(20))).toContain("FP");
  });
});


describe("fourth batch of 2025 Monster Manual Beast forms", () => {
  const form = (id: string) => WILD_SHAPE_BEASTS_2025.find((entry) => entry.id === id)!;

  it("preserves the stat blocks and attack data from Appendix A, pages 360–365", () => {
    expect(form("mm2025-giant-squid")).toMatchObject({ challengeRating: "5", armorClass: 12, hitPoints: 120, speeds: { swim: 80 } });
    expect(form("mm2025-giant-toad")).toMatchObject({ challengeRating: "1", hitPoints: 39 });
    expect(form("mm2025-giant-venomous-snake")).toMatchObject({ challengeRating: "1/4", armorClass: 14, hitPoints: 11 });
    expect(form("mm2025-giant-weasel")).toMatchObject({ challengeRating: "1/8", armorClass: 13, hitPoints: 9 });
    expect(form("mm2025-giant-wolf-spider")).toMatchObject({ challengeRating: "1/4", armorClass: 13, hitPoints: 11 });
    expect(form("mm2025-hippopotamus")).toMatchObject({ challengeRating: "4", armorClass: 14, hitPoints: 82, speeds: { swim: 30 } });
    expect(form("mm2025-hunter-shark")).toMatchObject({ challengeRating: "2", armorClass: 12, hitPoints: 45, speeds: { swim: 40 } });
    expect(form("mm2025-hyena")).toMatchObject({ challengeRating: "0", armorClass: 11, hitPoints: 5 });
    const squidRules = [...(form("mm2025-giant-squid").actions ?? []), ...(form("mm2025-giant-squid").reactions ?? [])].join(" ");
    expect(squidRules).toContain("Tintafelhő");
    expect(squidRules).toContain("naponta 1");
    const toadSwallow = form("mm2025-giant-toad").actions?.join(" ") ?? "";
    expect(toadSwallow).toContain("egyszerre csak egy célpontot");
    expect(toadSwallow).toContain("3d6 savsebzést");
    expect(toadSwallow).toContain("5 láb mozgással");
  });

  it("applies Druid level, Circle of the Moon, CR, and flight limits to this batch", () => {
    expect(validateWildShapeForm(form("mm2025-hyena"), druidWildShapeLimits(2))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-giant-weasel"), druidWildShapeLimits(2))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-giant-toad"), druidWildShapeLimits(2))).toContain("FP");
    expect(validateWildShapeForm(form("mm2025-giant-toad"), druidWildShapeLimits(4, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-hunter-shark"), druidWildShapeLimits(6, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-hippopotamus"), druidWildShapeLimits(12, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-giant-squid"), druidWildShapeLimits(18, true))).toBeNull();
  });
});

 
describe("fifth batch of 2025 Monster Manual Beast forms", () => {
  const form = (id: string) => WILD_SHAPE_BEASTS_2025.find((entry) => entry.id === id)!;

  it("preserves the stat blocks and attack data from Appendix A, pages 366–367", () => {
    expect(form("mm2025-owl")).toMatchObject({ challengeRating: "0", armorClass: 11, hitPoints: 1, speeds: { fly: 60 } });
    expect(form("mm2025-piranha")).toMatchObject({ challengeRating: "0", armorClass: 13, hitPoints: 1, speeds: { swim: 40 } });
    expect(form("mm2025-panther")).toMatchObject({ challengeRating: "1/4", armorClass: 13, hitPoints: 13, speeds: { climb: 40 } });
    expect(form("mm2025-plesiosaurus")).toMatchObject({ challengeRating: "2", armorClass: 13, hitPoints: 68, speeds: { swim: 40 } });
    expect(form("mm2025-polar-bear")).toMatchObject({ challengeRating: "2", armorClass: 12, hitPoints: 42, speeds: { swim: 40 } });
    expect(form("mm2025-polar-bear").actions?.join(" ")).toContain("Többtámadás");
    expect(form("mm2025-polar-bear").traits?.join(" ")).not.toContain("Többtámadás");
    expect(form("mm2025-pony")).toMatchObject({ challengeRating: "1/8", armorClass: 10, hitPoints: 11 });
    expect(form("mm2025-pteranodon")).toMatchObject({ challengeRating: "1/4", armorClass: 13, hitPoints: 13, speeds: { fly: 60 } });
    expect(form("mm2025-rat")).toMatchObject({ challengeRating: "0", armorClass: 10, hitPoints: 1, speeds: { climb: 20 } });
  });

  it("applies Druid level, Circle of the Moon, CR, and flight limits to this batch", () => {
    expect(validateWildShapeForm(form("mm2025-owl"), druidWildShapeLimits(2))).toContain("druida 8. szintjétől");
    expect(validateWildShapeForm(form("mm2025-panther"), druidWildShapeLimits(2))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-pteranodon"), druidWildShapeLimits(2))).toContain("druida 8. szintjétől");
    expect(validateWildShapeForm(form("mm2025-pteranodon"), druidWildShapeLimits(8))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-plesiosaurus"), druidWildShapeLimits(6, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-polar-bear"), druidWildShapeLimits(6, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-plesiosaurus"), druidWildShapeLimits(20))).toContain("FP");
  });
});


describe("sixth batch of 2025 Monster Manual Beast forms", () => {
  const form = (id: string) => WILD_SHAPE_BEASTS_2025.find((entry) => entry.id === id)!;

  it("preserves the stat blocks and attack data from Appendix A, pages 368–369", () => {
    expect(form("mm2025-raven")).toMatchObject({ challengeRating: "0", armorClass: 12, hitPoints: 2, speeds: { fly: 50 } });
    expect(form("mm2025-reef-shark")).toMatchObject({ challengeRating: "1/2", armorClass: 12, hitPoints: 22, speeds: { swim: 30 } });
    expect(form("mm2025-rhinoceros")).toMatchObject({ challengeRating: "2", armorClass: 13, hitPoints: 45 });
    expect(form("mm2025-riding-horse")).toMatchObject({ challengeRating: "1/4", armorClass: 11, hitPoints: 13, speeds: { walk: 60 } });
    expect(form("mm2025-warhorse")).toMatchObject({ challengeRating: "1/2", armorClass: 11, hitPoints: 19, speeds: { walk: 60 } });
    expect(form("mm2025-warhorse").attacks?.[0]).toMatchObject({ damage: "2d4+4", effect: expect.stringContaining("további 2d4 zúzó sebzést") });
    expect(form("mm2025-saber-toothed-tiger")).toMatchObject({ challengeRating: "2", armorClass: 13, hitPoints: 52 });
    expect(form("mm2025-scorpion")).toMatchObject({ challengeRating: "0", armorClass: 11, hitPoints: 1 });
    expect(form("mm2025-seahorse")).toMatchObject({ challengeRating: "0", armorClass: 12, hitPoints: 1, speeds: { swim: 20 }, attacks: [] });
    expect(form("mm2025-spider")).toMatchObject({ challengeRating: "0", armorClass: 12, hitPoints: 1, speeds: { climb: 20 } });
    expect(form("mm2025-rhinoceros").actions).toEqual([]);
    expect(form("mm2025-rhinoceros").attacks?.[0].effect).toContain("Nagy vagy kisebb méretű");
    expect(form("mm2025-rhinoceros").attacks?.[0].effect).toContain("további 2d8 szúró sebzést");
    expect(form("mm2025-rhinoceros").attacks?.[0].effect).toContain("Elesett állapotba kerül");
    expect(form("mm2025-saber-toothed-tiger").actions?.join(" ")).toContain("két Hasítás támadást");
    expect(form("mm2025-seahorse").actions?.join(" ")).toContain("alkalmi támadást");
    expect(form("mm2025-spider").traits?.join(" ")).toContain("Hálóvándor");
  });

  it("applies Druid level, Circle of the Moon, and CR limits to this batch", () => {
    expect(validateWildShapeForm(form("mm2025-raven"), druidWildShapeLimits(2))).toContain("druida 8. szintjétől");
    expect(validateWildShapeForm(form("mm2025-reef-shark"), druidWildShapeLimits(2))).toContain("FP");
    expect(validateWildShapeForm(form("mm2025-reef-shark"), druidWildShapeLimits(4))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-rhinoceros"), druidWildShapeLimits(6, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-rhinoceros"), druidWildShapeLimits(20))).toContain("FP");
    expect(validateWildShapeForm(form("mm2025-saber-toothed-tiger"), druidWildShapeLimits(6, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-saber-toothed-tiger"), druidWildShapeLimits(6))).toContain("FP");
    expect(validateWildShapeForm(form("mm2025-seahorse"), druidWildShapeLimits(2))).toBeNull();
  });
});


describe("seventh batch of 2025 Monster Manual Beast forms", () => {
  const form = (id: string) => WILD_SHAPE_BEASTS_2025.find((entry) => entry.id === id)!;

  it("preserves the Tiger stat block from Appendix A, page 371", () => {
    expect(form("mm2025-tiger")).toMatchObject({
      challengeRating: "1", armorClass: 13, hitPoints: 30, speeds: { walk: 40 },
      abilityScores: { str: 17, dex: 16, con: 14 },
      skillBonuses: { perception: 3, stealth: 7 },
    });
    expect(form("mm2025-tiger").attacks?.[0]).toMatchObject({
      attackBonus: 5, reach: "5 láb", damage: "2d6+3", damageType: "vágó",
      effect: "Nagy vagy kisebb célpont elesik.",
    });
    expect(form("mm2025-tiger").bonusActions?.join(" ")).toContain("Kiválás vagy az Elrejtőzés");
  });

  it("enforces the Tiger CR limit for base Druid and Circle of the Moon", () => {
    expect(validateWildShapeForm(form("mm2025-tiger"), druidWildShapeLimits(2))).toContain("0.25 FP");
    expect(validateWildShapeForm(form("mm2025-tiger"), druidWildShapeLimits(6, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-tiger"), druidWildShapeLimits(8))).toBeNull();
  });
});

 
describe("tenth batch of 2025 Monster Manual Beast forms", () => {
  const form = (id: string) => WILD_SHAPE_BEASTS_2025.find((entry) => entry.id === id)!;

  it("preserves the stat blocks and attack data from Appendix A, pages 361 and 365", () => {
    expect(form("mm2025-giant-wasp")).toMatchObject({ challengeRating: "1/2", armorClass: 13, hitPoints: 22, speeds: { walk: 10, fly: 50 } });
    expect(form("mm2025-mammoth")).toMatchObject({ challengeRating: "6", armorClass: 13, hitPoints: 126, speeds: { walk: 50 } });
    expect(form("mm2025-mastiff")).toMatchObject({ challengeRating: "1/8", armorClass: 12, hitPoints: 5 });
    expect(form("mm2025-mule")).toMatchObject({ challengeRating: "1/8", armorClass: 10, hitPoints: 11 });
    expect(form("mm2025-octopus")).toMatchObject({ challengeRating: "0", armorClass: 12, hitPoints: 3, speeds: { swim: 30 } });
    expect(form("mm2025-mastiff").attacks?.[0].effect).toContain("elesik");
    expect(form("mm2025-octopus").reactions?.join(" ")).toContain("Tintafelhő");
  });

  it("applies the CR and flight limits to the new forms", () => {
    expect(validateWildShapeForm(form("mm2025-giant-wasp"), druidWildShapeLimits(4))).toContain("druida 8. szintjétől");
    expect(validateWildShapeForm(form("mm2025-giant-wasp"), druidWildShapeLimits(4))).toContain("druida 8. szintjétől");
    expect(validateWildShapeForm(form("mm2025-giant-wasp"), druidWildShapeLimits(8))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-mammoth"), druidWildShapeLimits(17, true))).toContain("FP");
    expect(validateWildShapeForm(form("mm2025-mammoth"), druidWildShapeLimits(18, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-mastiff"), druidWildShapeLimits(2))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-octopus"), druidWildShapeLimits(2))).toBeNull();
  });
});


describe("eleventh batch of 2025 Monster Manual Beast forms", () => {
  const form = (id: string) => WILD_SHAPE_BEASTS_2025.find((entry) => entry.id === id)!;

  it("preserves the stat blocks and attack details from Appendix A", () => {
    expect(form("mm2025-allosaurus")).toMatchObject({ challengeRating: "2", armorClass: 13, hitPoints: 51, speeds: { walk: 60 }, abilityScores: { str: 19, dex: 13, con: 17 } });
    expect(form("mm2025-allosaurus").attacks).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "allosaurus-bite", attackBonus: 6, damage: "2d10+4" }),
      expect.objectContaining({ id: "allosaurus-claws", attackBonus: 6, damage: "1d8+4" }),
    ]));
    expect(form("mm2025-ankylosaurus")).toMatchObject({ challengeRating: "3", armorClass: 15, hitPoints: 68 });
    expect(form("mm2025-ankylosaurus").attacks?.[0]).toMatchObject({ attackBonus: 6, reach: "10 láb", damage: "1d10+4" });
    expect(form("mm2025-ape")).toMatchObject({ challengeRating: "1/2", armorClass: 12, hitPoints: 19, speeds: { walk: 30, climb: 30 } });
    expect(form("mm2025-ape").attacks).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "ape-fist", attackBonus: 5, damage: "1d4+3" }),
      expect.objectContaining({ id: "ape-rock", attackBonus: 5, damage: "2d6+3" }),
    ]));
    expect(form("mm2025-triceratops")).toMatchObject({ challengeRating: "5", armorClass: 14, hitPoints: 114, speeds: { walk: 50 } });
    expect(form("mm2025-triceratops").attacks?.[0]).toMatchObject({ attackBonus: 9, damage: "2d12+6" });
  });

  it("applies the CR limits to the new forms", () => {
    expect(validateWildShapeForm(form("mm2025-allosaurus"), druidWildShapeLimits(2))).toContain("FP");
    expect(validateWildShapeForm(form("mm2025-allosaurus"), druidWildShapeLimits(6, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-ankylosaurus"), druidWildShapeLimits(9, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-ape"), druidWildShapeLimits(4))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-triceratops"), druidWildShapeLimits(15, true))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-triceratops"), druidWildShapeLimits(15))).toContain("FP");
  });
});

 
describe("twelfth batch of 2025 Monster Manual Beast forms", () => {
  const form = (id: string) => WILD_SHAPE_BEASTS_2025.find((entry) => entry.id === id)!;

  it("preserves the stat blocks and attack data for the final common beasts", () => {
    expect(WILD_SHAPE_BEASTS_2025).toHaveLength(83);
    expect(form("mm2025-venomous-snake")).toMatchObject({ challengeRating: "1/8", armorClass: 12, hitPoints: 5, speeds: { walk: 30, swim: 30 }, senses: ["Vaklátás 10 láb"] });
    expect(form("mm2025-venomous-snake").attacks?.[0]).toMatchObject({ attackBonus: 4, damage: "1d4+2", effect: expect.stringContaining("1d6") });
    expect(form("mm2025-vulture")).toMatchObject({ challengeRating: "0", armorClass: 10, hitPoints: 5, speeds: { fly: 50 } });
    expect(form("mm2025-warhorse")).toMatchObject({ challengeRating: "1/2", armorClass: 11, hitPoints: 19, speeds: { walk: 60 } });
    expect(form("mm2025-warhorse").attacks?.[0]).toMatchObject({ damage: "2d4+4" });
    expect(form("mm2025-warhorse").attacks?.[0].effect).toContain("2d4");
    expect(form("mm2025-weasel")).toMatchObject({ challengeRating: "0", armorClass: 13, hitPoints: 1, speeds: { climb: 30 } });
    expect(form("mm2025-wolf")).toMatchObject({ challengeRating: "1/4", armorClass: 12, hitPoints: 11, speeds: { walk: 40 } });
    expect(form("mm2025-weasel")).toMatchObject({ abilityScores: { str: 3, dex: 16, con: 8 }, skillBonuses: { acrobatics: 5, perception: 3, stealth: 5 } });
    expect(form("mm2025-wolf")).toMatchObject({
      challengeRating: "1/4", armorClass: 12, hitPoints: 11, speeds: { walk: 40 },
      abilityScores: { str: 14, dex: 15, con: 12 },
      skillBonuses: { perception: 5, stealth: 4 },
    });
    expect(form("mm2025-wolf").traits?.join(" ")).toContain("Falkataktika");
    expect(form("mm2025-wolf").attacks?.[0]).toMatchObject({
      attackBonus: 4, reach: "5 láb", damage: "1d6+2",
      effect: "Közepes vagy kisebb célpont elesik.",
    });
    expect(form("mm2025-wolf").attacks?.[0].effect).toContain("elesik");
  });

  it("applies CR and flight limits to the twelfth batch", () => {
    expect(validateWildShapeForm(form("mm2025-venomous-snake"), druidWildShapeLimits(2))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-vulture"), druidWildShapeLimits(2))).toContain("druida 8. szintjétől");
    expect(validateWildShapeForm(form("mm2025-warhorse"), druidWildShapeLimits(2))).toContain("FP");
    expect(validateWildShapeForm(form("mm2025-warhorse"), druidWildShapeLimits(4))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-vulture"), druidWildShapeLimits(8))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-weasel"), druidWildShapeLimits(2))).toBeNull();
    expect(validateWildShapeForm(form("mm2025-wolf"), druidWildShapeLimits(2))).toBeNull();
  });
});


describe("2025 Monster Manual Beast saving throw bonuses", () => {
  const form = (id: string) => WILD_SHAPE_BEASTS_2025.find((entry) => entry.id === id)!;

  it("preserves every Beast saving throw bonus above its ability modifier", () => {
    expect(form("mm2025-ankylosaurus").savingThrowBonuses).toEqual({ str: 6 });
    expect(form("mm2025-camel").savingThrowBonuses).toEqual({ con: 5 });
    expect(form("mm2025-giant-boar").savingThrowBonuses).toEqual({ str: 5 });
    expect(form("mm2025-giant-goat").savingThrowBonuses).toEqual({ str: 5 });
    expect(form("mm2025-giant-rat").savingThrowBonuses).toEqual({ dex: 5 });
    expect(form("mm2025-giant-lizard").savingThrowBonuses).toEqual({ dex: 3 });
    expect(form("mm2025-giant-squid").savingThrowBonuses).toEqual({ str: 9, dex: 5 });
    expect(form("mm2025-goat").savingThrowBonuses).toEqual({ str: 2 });
    expect(form("mm2025-hippopotamus").savingThrowBonuses).toEqual({ str: 7 });
    expect(form("mm2025-mammoth").savingThrowBonuses).toEqual({ str: 10, con: 8 });
    expect(form("mm2025-mule").savingThrowBonuses).toEqual({ str: 4 });
    expect(form("mm2025-pony").savingThrowBonuses).toEqual({ str: 4 });
    expect(form("mm2025-rhinoceros").savingThrowBonuses).toEqual({ str: 7 });
    expect(form("mm2025-saber-toothed-tiger").savingThrowBonuses).toEqual({ str: 6, dex: 5 });
  });


});


describe("Black Bear action classification", () => {
  it("stores Multiattack under actions, not traits", () => {
    const blackBear = WILD_SHAPE_BEASTS_2025.find((form) => form.id === "mm2025-black-bear")!;
    expect(blackBear.traits).not.toContain(expect.stringContaining("Többtámadás"));
    expect(blackBear.actions?.join(" ")).toContain("Többtámadás: két Hasítás támadást hajt végre.");
  });
});
