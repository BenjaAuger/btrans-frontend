export type TripPreviewRequest = {
  origin?: string;
  destination?: string;
  kmOutbound: number;
  kmReturn: number;
  kmPerLiter: number;
  fuelPricePerLiter: number;
  tollsCost: number;
  viaticCost: number;
  baseSalaryCost: number;
  machineCostPerKm: number;
  tiresCostPerKm: number;
  machineAndTiresCost?: number;
  ownerProfitPct: number;
  driverPct: number;
  cargoKg?: number;
  insuranceCost: number;
  breakdownReserveCost: number;
  oilMaintenanceCost: number;
  truckMaintenanceCost: number;
  trailerMaintenanceCost: number;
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
    insuranceCost: number;
    breakdownReserveCost: number;
    oilMaintenanceCost: number;
    truckMaintenanceCost: number;
    trailerMaintenanceCost: number;
    truckFixedCosts: number;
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
    origin?: string | null;
    destination?: string | null;
  };
};

