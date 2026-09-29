import {
  IsEmail,
  IsString,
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
export class RegisterCustomerDto extends PublicFormDto {
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;
  @Email()
  @IsEmail()
  @MaxLength(254)
  email: string;
  @Phone()
  @IsString()
  @Matches(/^\+?\d{7,15}$/)
  @MaxLength(20)
  phone: string;
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;
}
