export type GlobalParameter = {
  id: string;
  key: string;
  value: string;
  validFrom?: string;
  validTo?: string | null;
  createdAt?: string;
};

export type SetGlobalParameterRequest = {
  key: string;
  value: string;
};

