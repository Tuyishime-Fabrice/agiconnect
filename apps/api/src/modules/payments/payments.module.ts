import { Module } from '@nestjs/common';
import { config } from '../../config';
import { PAYMENT_PROVIDER } from './provider';
import { MockPaymentProvider } from './mock.provider';
import { FlutterwaveProvider } from './flutterwave.provider';
import { NoPaymentProvider } from './none.provider';
import { PaymentsService } from './payments.service';
import { MembershipService } from './membership.service';
import { ReceiptsService } from './receipts.service';
import { PaymentsController } from './payments.controller';

@Module({
  controllers: [PaymentsController],
  providers: [
    { provide: PAYMENT_PROVIDER, useFactory: () => {
        const p = config().PAYMENT_PROVIDER;
        return p === 'flutterwave' ? new FlutterwaveProvider() : p === 'none' ? new NoPaymentProvider() : new MockPaymentProvider();
      },
    },
    PaymentsService,
    MembershipService,
    ReceiptsService,
  ],
  exports: [PaymentsService, MembershipService, ReceiptsService, PAYMENT_PROVIDER],
})
export class PaymentsModule {}
