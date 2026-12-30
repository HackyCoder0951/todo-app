import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdatePreferencesDto } from './dto/update-preference.dto';

@Injectable()
export class PreferencesService {
  constructor(private readonly prisma: PrismaService) {}

  get(userId: string) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { theme: true, compactTasks: true, defaultPriority: true },
    });
  }

  update(userId: string, dto: UpdatePreferencesDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        theme: dto.theme,
        compactTasks: dto.compactTasks,
        defaultPriority: dto.defaultPriority,
      },
      select: { theme: true, compactTasks: true, defaultPriority: true },
    });
  }
}
