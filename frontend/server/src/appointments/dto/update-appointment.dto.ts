import {
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
export class CompleteAppointmentDto {
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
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
export class ReturnDto extends RescheduleAppointmentDto {
  @IsUUID() customerId: string;
  @IsOptional() @IsString() @MaxLength(1200) internalNote?: string;
}
