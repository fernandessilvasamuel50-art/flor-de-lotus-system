import { Access } from '../common/security/access';
import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { Get, Param, StreamableFile, NotFoundException } from '@nestjs/common';

@Controller()
export class UploadController {
  constructor(private readonly prisma: PrismaService) {}

  @Access('public')
  @Get('uploads/:filename')
  async image(@Param('filename') filename: string) {
    const file = await this.prisma.upload.findUnique({ where: { filename } });
    if (!file) throw new NotFoundException();
    return new StreamableFile(file.content, { type: file.mime });
  }

  @Access('public')
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 4 * 1024 * 1024, files: 1, fields: 0, parts: 2 },
      fileFilter: (_, file, callback) => {
        if (
          !['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
        ) {
          return callback(
            new BadRequestException('Envie uma imagem JPEG, PNG ou WebP.'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  async uploadFile(@UploadedFile() file?: Express.Multer.File) {
    if (!file?.buffer) throw new BadRequestException('Nenhum arquivo enviado.');
    const bytes = file.buffer;
    const isJpeg = bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    const isPng = bytes
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isWebp =
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP';
    const extension =
      file.mimetype === 'image/jpeg' && isJpeg
        ? 'jpg'
        : file.mimetype === 'image/png' && isPng
          ? 'png'
          : file.mimetype === 'image/webp' && isWebp
            ? 'webp'
            : null;
    if (!extension) throw new BadRequestException('Imagem inválida.');
    const filename = randomUUID() + '.' + extension;
    await this.prisma.upload.create({
      data: { filename, mime: file.mimetype, content: new Uint8Array(bytes) },
      select: { filename: true },
    });
    return { url: '/uploads/' + filename, filename };
  }
}
