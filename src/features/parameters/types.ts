export type GlobalParameter = {
  id: string;
  key: string;
  value: string;
  effectiveFrom?: string;
  effectiveTo?: string | null;
  createdAt?: string;
};

export type SetGlobalParameterRequest = {
  key: string;
  value: string;
};

