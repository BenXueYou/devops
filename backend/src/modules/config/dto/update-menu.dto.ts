import { IsInt, IsOptional, IsString, Min } from "class-validator";

export class UpdateMenuDto {
  @IsInt()
  @Min(1)
  id!: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  path?: string;

  @IsOptional()
  @IsString()
  icon?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  parentId?: number;
}
