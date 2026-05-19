import {
  WorkspaceBlueprint,
  WorkspaceBlueprintCreateInput,
  WorkspaceBlueprintUpdateInput,
} from "../models/workspace-blueprint.model";

export const WORKSPACE_BLUEPRINT_REPOSITORY = Symbol("WORKSPACE_BLUEPRINT_REPOSITORY");

export interface WorkspaceBlueprintRepository {
  findAll(): Promise<WorkspaceBlueprint[]>;
  findById(id: number): Promise<WorkspaceBlueprint | null>;
  create(input: WorkspaceBlueprintCreateInput): Promise<WorkspaceBlueprint>;
  update(id: number, input: WorkspaceBlueprintUpdateInput): Promise<WorkspaceBlueprint | null>;
  countTaskReferences(id: number): Promise<number>;
  deleteById(id: number): Promise<boolean>;
}