export type Assignment = {
  id: string;
  driverId: string;
  truckId: string;
  startsAt: string;
  endsAt?: string | null;
  reason?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateAssignmentRequest = {
  driverId: string;
  truckId: string;
  startsAt: string;
  endsAt?: string;
  reason?: string;
};

export type UpdateAssignmentRequest = Partial<CreateAssignmentRequest>;

