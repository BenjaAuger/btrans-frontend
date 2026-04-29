export type Driver = {
  id: string;
  rut: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  truckId?: string | null;
  viaticCostDefault?: string | number | null;
  baseSalaryCostDefault?: string | number | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateDriverRequest = {
  rut: string;
  name: string;
  phone?: string;
  email?: string;
  truckId?: string;
  viaticCostDefault?: number;
  baseSalaryCostDefault?: number;
};

export type UpdateDriverRequest = Partial<CreateDriverRequest>;

