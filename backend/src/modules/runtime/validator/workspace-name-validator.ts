import { Injectable } from "@nestjs/common";
import { ValidationIssue } from "../types/validation-result.type";

@Injectable()
export class WorkspaceNameValidator {
  validate(workspaceName: string): ValidationIssue[] {
    const errors: ValidationIssue[] = [];
    const value = workspaceName.trim();

    if (!value) {
      errors.push({
        level: "ERROR",
        code: "workspace_name_empty",
        message: "workspace name is empty",
      });
      return errors;
    }

    if (value.includes("..") || value.includes("/") || value.includes("\\")) {
      errors.push({
        level: "ERROR",
        code: "workspace_name_invalid",
        message: "workspace name contains invalid path characters",
        meta: { workspaceName },
      });
    }

    if (/[\u0000-\u001f\u007f]/.test(value)) {
      errors.push({
        level: "ERROR",
        code: "workspace_name_invalid",
        message: "workspace name contains control characters",
        meta: { workspaceName },
      });
    }

    if (value.length > 80) {
      errors.push({
        level: "ERROR",
        code: "workspace_name_too_long",
        message: "workspace name is too long, maximum length is 80",
        meta: { workspaceName, maxLength: 80 },
      });
    }

    return errors;
  }
}