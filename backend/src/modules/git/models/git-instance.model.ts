export interface GitInstance {
  id: number;
  name: string;
  url: string;
  token: string;
  createdAt: string;
  updatedAt: string;
}

export interface GitInstanceView {
  id: number;
  name: string;
  url: string;
  createdAt: string;
  updatedAt: string;
}

export interface GitInstanceUpsertInput {
  name: string;
  url: string;
  token: string;
}

export interface GitInstanceUpdateInput {
  name?: string;
  url?: string;
  token?: string;
}