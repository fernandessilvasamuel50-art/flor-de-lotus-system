import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  Max,
  MaxLength,
  IsInt,
} from 'class-validator';

export class UpdateServiceDto {
  @MaxLength(120)
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  description?: string;

  @IsNumber()
  @Min(0)
  @Max(100000)
  @IsOptional()
  price?: number | null;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  priceText?: string | null;

  @IsInt()
  @Min(1)
  @Max(1440)
  @IsOptional()
  durationMinutes?: number;

  @IsBoolean()
  @IsOptional()
  active?: boolean;

  @IsBoolean()
  @IsOptional()
  requiresImage?: boolean;
}
