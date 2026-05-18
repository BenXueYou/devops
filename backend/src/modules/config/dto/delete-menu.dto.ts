import { IsInt, Min } from "class-validator";

export class DeleteMenuDto {
  @IsInt()
  @Min(1)
  id!: number;
}
