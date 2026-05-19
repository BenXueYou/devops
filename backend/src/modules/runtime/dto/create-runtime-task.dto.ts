import { Type } from "class-transformer";
import { IsInt, Min } from "class-validator";

export class CreateRuntimeTaskDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  blueprintId!: number;
}