import { Type } from "class-transformer";
import { IsInt, Min } from "class-validator";

export class TestConnectionQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  instanceId!: number;
}
