export type TollCategory = 'CAT3' | 'CAT4';

export type Truck = {
  id: string;
  model: string;
  year: number;
  patent: string;
  axleCount: number;
  tollCategory: TollCategory;
  kmPerLiter: number;
  currentKm: number;
  tireCountTruck: number;
  tireCountTrailer: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateTruckRequest = Omit<
  Truck,
  'id' | 'createdAt' | 'updatedAt'
>;

export type UpdateTruckRequest = Partial<CreateTruckRequest>;

