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
  machineAndTiresCost: number;
  ownerProfitPct: number;
  driverPct: number;
  cargoKg?: number;
  driverCargoCost: number;
  insuranceCost: number;
  breakdownReserveCost: number;
  oilMaintenanceCost: number;
  truckMaintenanceCost: number;
  trailerMaintenanceCost: number;
};

export type TripType = 'RECURRENT' | 'OCCASIONAL';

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
    cargoExtraCost: number;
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
    driverCargoCost: number;
    cargoKg: number | null;
    origin?: string | null;
    destination?: string | null;
  };
};

export type TripDefaultsResponse = {
  driverId: string;
  truckId: string;
  defaults: Record<string, number | null>;
  missing: string[];
  sources: Record<string, 'driver' | 'truck' | 'truckParameter' | 'global' | 'manual'>;
};

export type CreateTripRequest = TripPreviewRequest & {
  driverId: string;
  truckId: string;
  origin: string;
  destination: string;
  tripType: TripType;
  truckKmStart?: number;
  departureAt?: string;
  notes?: string;
};

export type CreateTripResponse = unknown;

export type TripListItem = {
  id: string;
  createdAt: string;
  origin: string;
  destination: string;
  kmTotal: number;
  status: string;
  driver: { id: string; name: string; rut: string };
  truck: { id: string; model: string; patent: string };
  summary: null | {
    totalCosts: string | number;
    suggestedPrice: string | number;
    driverPayment: string | number;
    ownerNetProfit: string | number;
  };
};

export type TripCostItem = {
  id: string;
  concept: string;
  amount: string | number;
  isEditable: boolean;
  notes?: string | null;
};

export type TripSummaryItem = {
  totalCosts: string | number;
  ownerProfitPct: string | number;
  suggestedPrice: string | number;
  driverPct: string | number;
  driverPayment: string | number;
  ownerNetProfit: string | number;
};

export type TripDetail = {
  id: string;
  createdAt: string;
  driverId: string;
  truckId: string;
  origin: string;
  destination: string;
  kmOutbound: number;
  kmReturn: number;
  kmTotal: number;
  cargoKg: number | null;
  tripType: TripType;
  status: string;
  truckKmStart: number | null;
  departureAt: string | null;
  notes: string | null;
  driver: { id: string; name: string; rut: string };
  truck: { id: string; model: string; patent: string; kmPerLiter: string | number };
  costs: TripCostItem[];
  summary: TripSummaryItem | null;
};

export type UpdateTripRequest = Partial<CreateTripRequest>;

