import { Trim } from '../../common/security/validation';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class SendMessageDto {
  @Trim()
  @MinLength(1)
  @IsString()
  @MaxLength(2000)
  content: string;
}
