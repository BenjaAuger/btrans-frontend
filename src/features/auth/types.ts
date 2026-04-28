export type AuthLoginRequest = {
  email: string;
  password: string;
};

export type AuthLoginResponse = {
  accessToken: string;
};

export type AuthMeResponse = {
  id: string;
  email: string;
};

