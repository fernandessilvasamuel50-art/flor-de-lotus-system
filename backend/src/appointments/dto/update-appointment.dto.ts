import {
  IsISO8601,
  IsNumber,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';
export class CompleteAppointmentDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100000)
  finalPrice?: number;
}
export class RescheduleAppointmentDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  date: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  startTime: string;
}
