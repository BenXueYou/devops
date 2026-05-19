import { Type } from "class-transformer";
import { IsInt, Min } from "class-validator";

export class GeneratePlanDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  blueprintId!: number;
}