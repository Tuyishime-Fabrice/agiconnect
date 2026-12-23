import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { CoreModule } from './core.module';
import { AuthGuard } from './common/auth.guard';
import { AuthModule } from './modules/auth/auth.module';
import { ProfilesModule } from './modules/profiles/profiles.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { RecognitionModule } from './modules/recognition/recognition.module';
import { EventsModule } from './modules/events/events.module';
import { OpportunitiesModule } from './modules/opportunities/opportunities.module';
import { LibraryModule } from './modules/library/library.module';
import { PeopleModule } from './modules/people/people.module';
import { CirclesModule } from './modules/circles/circles.module';
import { OrganisationsModule } from './modules/organisations/organisations.module';
import { ContentModule } from './modules/content/content.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { HomeModule } from './modules/home/home.module';
import { AdminModule } from './modules/admin/admin.module';
import { ReportsModule } from './modules/reports/reports.module';
import { PrivacyModule } from './modules/privacy/privacy.module';
import { SiteModule } from './modules/site/site.module';
import { MemberSessionsModule } from './modules/member-sessions/member-sessions.module';
import { StoriesModule } from './modules/stories/stories.module';
import { CoursesModule } from './modules/courses/courses.module';
import { LearnModule } from './modules/courses/learn';
import { SearchModule } from './modules/search/search.module';
import { DigestService } from './jobs/digest.service';
import { SystemController } from './modules/system/system.controller';

@Module({
  imports: [
    CoreModule,
    AuthModule,
    ProfilesModule,
    PaymentsModule,
    RecognitionModule,
    EventsModule,
    OpportunitiesModule,
    LibraryModule,
    PeopleModule,
    CirclesModule,
    OrganisationsModule,
    ContentModule,
    NotificationsModule,
    HomeModule,
    AdminModule,
    ReportsModule,
    PrivacyModule,
    SiteModule,
    MemberSessionsModule,
    StoriesModule,
    SearchModule,
    CoursesModule,
    LearnModule,
  ],
  controllers: [SystemController],
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }, DigestService],
})
export class AppModule {}
