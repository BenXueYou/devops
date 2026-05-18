import { IsInt, Min } from "class-validator";

export class DeleteInstanceDto {
  @IsInt()
  @Min(1)
  id!: number;
}
