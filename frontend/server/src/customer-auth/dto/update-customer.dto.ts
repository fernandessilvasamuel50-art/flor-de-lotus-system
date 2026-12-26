import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Email, Phone, Trim } from '../../common/security/validation';
export class UpdateCustomerDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;
  @IsOptional()
  @Email()
  @IsEmail()
  @MaxLength(254)
  email?: string;
  @IsOptional()
  @Phone()
  @IsString()
  @Matches(/^\+?\d{7,15}$/)
  @MaxLength(20)
  phone?: string;
}
