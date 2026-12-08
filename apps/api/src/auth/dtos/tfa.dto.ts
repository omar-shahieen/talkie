import { IsNumberString, Length } from 'class-validator';

export class VerifyTfaDto {
  @IsNumberString()
  @Length(6, 6)
  tfaToken!: string;
}
