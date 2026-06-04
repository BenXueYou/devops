import { Type } from "class-transformer";
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from "class-validator";

class ImportBlueprintProjectDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectId!: number;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  branch!: string;

  @IsOptional()
  @IsIn(["branch", "tag"])
  refType?: "branch" | "tag";
}

export class ImportBlueprintDto {
  @IsString()
  @IsNotEmpty()
  workspaceName!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  gitInstanceId!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ImportBlueprintProjectDto)
  projects!: ImportBlueprintProjectDto[];
}
