import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  Email,
  Phone,
  PublicFormDto,
  Trim,
} from '../../common/security/validation';
export class CreateAppointmentDto extends PublicFormDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  serviceIds: string[];
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  date: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  startTime: string;
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  customerName: string;
  @Phone()
  @IsString()
  @Matches(/^\+?\d{7,15}$/)
  @MaxLength(20)
  customerPhone: string;
  @Email()
  @IsEmail()
  @MaxLength(254)
  customerEmail: string;
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string;
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
