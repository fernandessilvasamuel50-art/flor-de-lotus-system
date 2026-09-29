import { Transform } from 'class-transformer';
import { IsEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
export const Email = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
export const Phone = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/[\s().-]/g, '') : value,
  );
export class PublicFormDto {
  @IsOptional()
  @IsString()
  @MaxLength(0)
  @IsEmpty()
  website?: string;
}
