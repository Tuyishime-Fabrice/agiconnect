import { Module } from '@nestjs/common';
import { PaymentsModule } from '../payments/payments.module';
import { RecognitionModule } from '../recognition/recognition.module';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

@Module({ imports: [PaymentsModule, RecognitionModule], controllers: [EventsController], providers: [EventsService], exports: [EventsService] })
export class EventsModule {}
