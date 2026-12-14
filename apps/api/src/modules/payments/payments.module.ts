import { Module } from '@nestjs/common';
import { config } from '../../config';
import { PAYMENT_PROVIDER } from './provider';
import { MockPaymentProvider } from './mock.provider';
import { FlutterwaveProvider } from './flutterwave.provider';
import { PaymentsService } from './payments.service';
import { MembershipService } from './membership.service';
import { ReceiptsService } from './receipts.service';
import { PaymentsController } from './payments.controller';

@Module({
  controllers: [PaymentsController],
  providers: [
    { provide: PAYMENT_PROVIDER, useFactory: () => (config().PAYMENT_PROVIDER === 'flutterwave' ? new FlutterwaveProvider() : new MockPaymentProvider()) },
    PaymentsService,
    MembershipService,
    ReceiptsService,
  ],
  exports: [PaymentsService, MembershipService, ReceiptsService, PAYMENT_PROVIDER],
})
export class PaymentsModule {}
