import { IsString, IsArray, IsOptional, IsDateString } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateBookingDto {
  @ApiProperty()
  @IsString()
  salonId: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  serviceIds: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stylistId?: string;

  @ApiProperty({ example: "2026-11-15T14:00:00Z" })
  @IsDateString()
  slotTime: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
