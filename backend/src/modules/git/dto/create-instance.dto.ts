import { IsNotEmpty, IsString, IsUrl } from "class-validator";

export class CreateInstanceDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsUrl({ require_tld: false }, { message: "url must be a valid URL" })
  url!: string;

  @IsString()
  @IsNotEmpty()
  token!: string;
}
