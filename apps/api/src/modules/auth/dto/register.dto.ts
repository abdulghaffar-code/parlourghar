import { IsEmail, IsString, MinLength, IsOptional, IsEnum } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class RegisterDto {
  @ApiProperty({ example: "Sana Ahmed" })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ example: "sana@example.com" })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: "+923001234567" })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: "Clifton" })
  @IsOptional()
  @IsString()
  area?: string;

  @ApiProperty({ example: "password123" })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({ enum: ["CLIENT", "SALON_OWNER"], default: "CLIENT" })
  @IsOptional()
  @IsEnum(["CLIENT", "SALON_OWNER"])
  role?: "CLIENT" | "SALON_OWNER";
}
