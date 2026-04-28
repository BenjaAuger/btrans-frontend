export type TripPreviewRequest = {
  kmOutbound: number;
  kmReturn: number;
  kmPerLiter: number;
  fuelPricePerLiter: number;
  tollsCost: number;
  viaticCost: number;
  baseSalaryCost: number;
  machineCostPerKm: number;
  tiresCostPerKm: number;
  ownerProfitPct: number;
  driverPct: number;
  cargoKg?: number;
};

export type TripPreviewResponse = {
  kmTotal: number;
  litersRequired: number;
  breakdown: {
    fuelCost: number;
    tollsCost: number;
    viaticCost: number;
    baseSalaryCost: number;
    machineAndTiresCost: number;
  };
  totals: {
    totalCosts: number;
    suggestedPrice: number;
    driverPayment: number;
    ownerNetProfit: number;
  };
  meta: {
    ownerProfitPct: number;
    driverPct: number;
    cargoKg: number | null;
  };
};

