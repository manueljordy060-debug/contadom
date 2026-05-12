import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { NcfController } from './ncf.controller';
import { NcfService } from './ncf.service';

@Module({
  imports: [PrismaModule],
  controllers: [NcfController],
  providers: [NcfService],
  exports: [NcfService],
})
export class NcfModule {}
