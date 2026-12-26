import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { Email, PublicFormDto } from '../../common/security/validation';
export class LoginCustomerDto extends PublicFormDto {
  @Email()
  @IsEmail()
  @MaxLength(254)
  email: string;
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}
