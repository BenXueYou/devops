import { Type } from "class-transformer";
import { IsInt, Min } from "class-validator";

export class DeleteBlueprintDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id!: number;
}
