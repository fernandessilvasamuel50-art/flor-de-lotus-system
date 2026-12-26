import {
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
export class AnalyzeAppointmentDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100000)
  estimatedMin?: number;
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100000)
  estimatedMax?: number;
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  evaluationNotes?: string;
}
