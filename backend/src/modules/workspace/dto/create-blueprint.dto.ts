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

export class CreateBlueprintProjectDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectId!: number;

  @IsString()
  @IsNotEmpty()
  projectName!: string;

  @IsString()
  @IsNotEmpty()
  branch!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  order!: number;
}

export class CreateBlueprintDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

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
  @Type(() => CreateBlueprintProjectDto)
  projects!: CreateBlueprintProjectDto[];
}
