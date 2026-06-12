import { Type } from "class-transformer";
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from "class-validator";

export class TriggerCiBuildProjectDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectId!: number;

  @IsString()
  @IsNotEmpty()
  projectName!: string;

  @IsOptional()
  @IsString()
  pathWithNamespace?: string;

  @IsString()
  @IsNotEmpty()
  ref!: string;
}

export class TriggerCiBuildDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  instanceId!: number;

  @IsString()
  @IsNotEmpty()
  productName!: string;

  @IsOptional()
  @IsString()
  taskName?: string;

  @IsOptional()
  @IsString()
  version?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  triggeredBy?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TriggerCiBuildProjectDto)
  projects!: TriggerCiBuildProjectDto[];
}
