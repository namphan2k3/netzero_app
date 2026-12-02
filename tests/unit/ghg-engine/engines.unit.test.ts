import { describe, it, expect } from "vitest";
import {
  calculateElectricity,
  calculateFixedCombustion,
  calculateGreenTree,
  calculateLeakMcl,
  calculateLeakPccc,
  calculateLeakXlnt,
  calculateMobileCombustion,
  calculateProcessCement,
  calculateProcessCoal,
  calculateProcessSteel,
  calculateSteam,
  KCAL_PER_KG_TO_TJ_PER_1000_TONS,
  parseDecimalInput,
  round3,
} from "@/features/ghg-engine";

describe("GHG Calculation Engine – Unit & Edge-Case Verification (11 Branches)", () => {
  it("parses Vietnamese comma decimals and rounds consistently with PHP round($x, 3)", () => {
    expect(parseDecimalInput("12,5")).toBe(12.5);
    expect(parseDecimalInput("0")).toBe(0);
    expect(parseDecimalInput("")).toBe(0);
    expect(round3(1.005)).toBe(1.005);
    expect(round3(123.4564)).toBe(123.456);
    expect(round3(123.4566)).toBe(123.457);
  });

  it("calculates Fixed & Mobile Combustion with default fuel heat and Kcal/kg conversion", () => {
    const fixed = calculateFixedCombustion({
      amountUse: "10,5",
      unit: "Nghìn tấn",
      useDefault: true,
      fuel: { value: 43, value_million: 36.3 },
      emissionFactors: { CO2: 74100, CH4: 3, N2O: 0.6 },
      gwp: { CO2: 1, CH4: 28, N2O: 265 },
    });
    // heat = 43, CO2 = 10.5 * 43 * 74100 * 1 / 1000 = 33456.15
    expect(fixed.heatingValue).toBe(43);
    expect(fixed.co2).toBeCloseTo(33456.15, 6);
    expect(fixed.totalTco2e).toBe(round3(fixed.co2 + fixed.ch4 + fixed.n2o));

    const mobileCustom = calculateMobileCombustion({
      amountUse: 2,
      unit: "Triệu lít",
      useDefault: false,
      customHeatingValue: "10000",
      unitValue: "Kcal / kg",
      emissionFactors: { CO2: 74100, CH4: 3.9, N2O: 3.9 },
      gwp: { CO2: 1, CH4: 28, N2O: 265 },
    });
    expect(mobileCustom.heatingValue).toBeCloseTo(
      10000 * KCAL_PER_KG_TO_TJ_PER_1000_TONS,
      8,
    );
    expect(mobileCustom.totalTco2e).toBeGreaterThan(0);

    expect(() =>
      calculateFixedCombustion({
        amountUse: -5,
        emissionFactors: { CO2: 1, CH4: 1, N2O: 1 },
        gwp: { CO2: 1, CH4: 1, N2O: 1 },
      }),
    ).toThrow();
  });

  it("calculates Leakage MCL (option1 & option2), PCCC, and XLNT (option1 & option2)", () => {
    const mcl1 = calculateLeakMcl({
      option: "option1",
      rechargeKg: "12,5",
      gasGwp: 2088,
    });
    expect(mcl1.co2).toBe(26100);
    expect(mcl1.totalTco2e).toBe(26.1);

    const mcl2 = calculateLeakMcl({
      option: "option2",
      newKg: 100,
      availableKg: 200,
      disposalKg: 50,
      newRatePercent: 5,
      availableRatePercent: 10,
      disposalRatePercent: 20,
      gasGwp: 1430,
    });
    // CO2 = (500 + 2000 + 1000)/100 = 35 kg; total = 35 * 1430 / 1000 = 50.05
    expect(mcl2.totalGasKg).toBe(350);
    expect(mcl2.co2).toBe(35);
    expect(mcl2.totalTco2e).toBe(50.05);

    const pccc = calculateLeakPccc({
      amountPerCylinderKg: 5,
      totalCylinders: 20,
      dischargedCylinders: 2,
      leakRatePercent: 2,
      co2Gwp: 1,
    });
    // CO2 = (20-2)*5*0.02 + 2*5 = 1.8 + 10 = 11.8 kg -> 0.012 tCO2e
    expect(pccc.co2Kg).toBe(11.8);
    expect(pccc.totalTco2e).toBe(0.012);

    const xlnt1 = calculateLeakXlnt({
      option: "option1",
      bodIn: 300,
      bodOut: 50,
      amoniIn: 40,
      amoniOut: 10,
      totalWaterM3: 1000,
      bo: 0.6,
      mcf: 0.8,
      ch4Gwp: 28,
      n2oGwp: 265,
    });
    // BOD = 250 kg, CH4 = 250 * 0.48 = 120 kg, N2O = 30 kg
    // total = (120*28 + 30*265)/1000 = (3360 + 7950)/1000 = 11.31
    expect(xlnt1.ch4Kg).toBe(120);
    expect(xlnt1.n2oKg).toBe(30);
    expect(xlnt1.totalTco2e).toBe(11.31);

    const xlnt2 = calculateLeakXlnt({
      option: "option2",
      totalStaff: 100,
      workDay: 22,
      workHour: 8,
      emissionBod: 40,
      bo: 0.6,
      mcf: 0.5,
      ch4Gwp: 28,
      n2oGwp: 265,
    });
    expect(xlnt2.n2oKg).toBe(0);
    expect(xlnt2.totalTco2e).toBeGreaterThan(0);
  });

  it("calculates Process Cement, Steel (multi-stage), and Coal (multi & single)", () => {
    const cement = calculateProcessCement({
      limestone: 1000,
      caoLimestone: 50,
      mgoLimestone: 2,
      clay: 200,
      caoClay: 5,
      mgoClay: 1,
      cementAmount: 800,
    });
    // e_L = 1000 * (50*0.785 + 2*1.092) / 100 = 414.34
    // e_S = 200 * (5*0.785 + 1*1.092) / 100 = 10.034
    expect(cement.totalTco2e).toBe(424.374);

    const steel = calculateProcessSteel({
      option: "yes",
      co2Gwp: 1,
      ch4Gwp: 28,
      stages: [
        { steelId: "s1", amount: 5000, co2Factor: 2.9931, ch4Factor: 0 },
        { steelId: "s2", amount: 1000, co2Factor: 0.2, ch4Factor: 0.001 },
      ],
    });
    expect(steel.totalAmount).toBe(6000);
    expect(steel.items[0]?.totalTco2e).toBeCloseTo(14965.5, 4);
    expect(steel.items[1]?.totalTco2e).toBeCloseTo(228, 4);
    expect(steel.totalTco2e).toBeCloseTo(15193.5, 4);

    const coalMulti = calculateProcessCoal({
      mode: "multi",
      amountUndergroundDuring: 1000,
      amountSurfaceDuring: 500,
      amountUndergroundPost: 1000,
      amountSurfacePost: 500,
      coefUndergroundDuring: 18,
      coefSurfaceDuring: 1.2,
      coefUndergroundPost: 2.5,
      coefSurfacePost: 0.1,
      ch4Gwp: 28,
    });
    expect(coalMulti.amount).toBe(1500);
    expect(coalMulti.ch4Tons).toBe(round3(21150 * 0.00067));
    expect(coalMulti.totalTco2e).toBe(round3(21150 * 0.00067 * 28));

    const coalSingle = calculateProcessCoal({
      mode: "single",
      amountTons: 1000,
      coefCh4: 18,
      ch4Gwp: 28,
    });
    expect(coalSingle.ch4Tons).toBe(12.06);
    expect(coalSingle.totalTco2e).toBe(337.68);
  });

  it("calculates Scope 2 Electricity, Scope 2 Steam, and Green Tree Absorption", () => {
    const elec = calculateElectricity({
      amountUseMwh: "1500,5",
      annualGridFactor: 0.6592,
      co2Gwp: 1,
    });
    expect(elec.co2).toBeCloseTo(989.1296, 6);
    expect(elec.totalTco2e).toBe(989.13);

    const steam = calculateSteam({
      amountUseTons: 100,
      enthalpy: 2770,
      efficiency: 0.85,
      emissionFactors: { CO2: 74100, CH4: 3, N2O: 0.6 },
      gwp: { CO2: 1, CH4: 28, N2O: 265 },
    });
    expect(steam.totalTco2e).toBeGreaterThan(0);

    expect(() =>
      calculateSteam({
        amountUseTons: 100,
        enthalpy: 2770,
        efficiency: 0,
        emissionFactors: { CO2: 74100, CH4: 3, N2O: 0.6 },
        gwp: { CO2: 1, CH4: 28, N2O: 265 },
      }),
    ).toThrow();

    const tree = calculateGreenTree({
      treeCount: 100,
      treeType: "hard_wood",
      growthRate: "M",
      factorRow: {
        age_label: "5",
        hw_s: 3.1,
        hw_m: 5.5,
        hw_f: 8.2,
        c_s: 1.8,
        c_m: 3.0,
        c_f: 4.4,
      },
    });
    // G4 = 100 * 5.5 * 0.4536 = 249.48 kg C; CO2 = 249.48 * 3.67 / 1000 = 0.9155916 tCO2
    expect(tree.carbonKg).toBeCloseTo(249.48, 6);
    expect(tree.co2AbsorbedTons).toBeCloseTo(0.9155916, 6);
  });
});
