import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";
import { MENU_TYPES, MenuType } from "../menu-rules";

export class CreateMenuDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsIn(MENU_TYPES)
  type!: MenuType;

  @IsOptional()
  @IsString()
  appId?: string;

  @IsOptional()
  @IsString()
  appName?: string;

  @IsOptional()
  @IsString()
  path?: string;

  @IsOptional()
  @IsString()
  permission?: string;

  @IsOptional()
  @IsString()
  permissionCode?: string;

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

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
