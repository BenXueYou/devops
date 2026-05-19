import { GitInstance, GitInstanceUpdateInput, GitInstanceUpsertInput, GitInstanceView } from "../models/git-instance.model";

export const GIT_INSTANCE_REPOSITORY = Symbol("GIT_INSTANCE_REPOSITORY");

export interface GitInstanceRepository {
  findAllViews(): Promise<GitInstanceView[]>;
  findByIdForUse(id: number): Promise<GitInstance | null>;
  create(input: GitInstanceUpsertInput): Promise<GitInstanceView>;
  update(id: number, input: GitInstanceUpdateInput): Promise<GitInstanceView | null>;
  deleteById(id: number): Promise<boolean>;
}