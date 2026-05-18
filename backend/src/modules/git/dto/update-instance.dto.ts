import { IsInt, IsOptional, IsString, IsUrl, Min } from "class-validator";

export class UpdateInstanceDto {
  @IsInt()
  @Min(1)
  id!: number;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false }, { message: "url must be a valid URL" })
  url?: string;

  @IsOptional()
  @IsString()
  token?: string;
}
