# Entity relationship diagram

Generated from `apps/api/prisma/schema.prisma` by `python3 tools/erd.py`. Do not edit by hand.

72 tables. Conventions: UUID v7 keys, `createdAt` and `updatedAt` on every table, money as whole RWF integers, timestamps in UTC, deletion by anonymisation. Relationships drawn below are the ones enforced by foreign keys; other `...Id` columns (marked FK) are soft references kept so that modules do not share tables.

```mermaid
erDiagram
    User {
        String id PK
        String email UK
        DateTime emailVerifiedAt
        String phone
        DateTime phoneVerifiedAt
        String passwordHash
        enum status
        String locale
        String timeZone
        String totpSecret
        DateTime totpEnabledAt
        String recoveryCodeHashes
        Boolean isBreakGlass
        DateTime lastLoginAt
        DateTime deletionRequestedAt
        DateTime anonymisedAt
        String mergedIntoId FK
        DateTime createdAt
        DateTime updatedAt
    }
    AuthIdentity {
        String id PK
        String userId FK
        String provider
        String providerUserId FK
        DateTime createdAt
        DateTime updatedAt
    }
    Session {
        String id PK
        String userId FK
        String tokenHash UK
        String userAgent
        String ipHash
        Boolean mfaVerified
        Boolean isStaff
        DateTime lastSeenAt
        DateTime expiresAt
        DateTime revokedAt
        DateTime createdAt
        DateTime updatedAt
    }
    OneTimeToken {
        String id PK
        enum kind
        String tokenHash UK
        String userId FK
        Json meta
        DateTime expiresAt
        DateTime usedAt
        DateTime createdAt
        DateTime updatedAt
    }
    PhoneOtp {
        String id PK
        String userId FK
        String phone
        String codeHash
        Int attempts
        DateTime expiresAt
        DateTime usedAt
        DateTime createdAt
        DateTime updatedAt
    }
    UserRole {
        String id PK
        String userId FK
        String role
        String scopeType
        String scopeId FK
        String reason
        String grantedBy
        DateTime createdAt
        DateTime updatedAt
    }
    MemberProfile {
        String userId PK
        String firstName
        String lastName
        String photoKey
        String headline
        String organisation
        String jobTitle
        String country
        String city
        String bio
        String skills
        String goals
        String pillarIds
        String education
        String linkedinUrl
        String languages
        String careerStage
        Int graduationYear
        Boolean openToIntros
        String introTopics
        String introContact
        Boolean directoryVisible
        Boolean showOrganisation
        Boolean personalisation
        Boolean alertsEnabled
        String alertPillarIds
        String alertTypes
        Boolean lowDataMode
        enum mentorStatus
        String mentorTopics
        Int mentorMonthlyCap
        DateTime onboardingCompletedAt
        DateTime cocAcceptedAt
        DateTime studentVerifiedUntil
        Int completeness
        DateTime createdAt
        DateTime updatedAt
    }
    VerificationRequest {
        String id PK
        String userId FK
        enum kind
        String fileKey
        String note
        enum status
        String reviewerId FK
        DateTime decidedAt
        String reason
        DateTime fileDeletedAt
        DateTime createdAt
        DateTime updatedAt
    }
    InstitutionDomain {
        String id PK
        String domain UK
        String institutionName
        Boolean active
        DateTime createdAt
        DateTime updatedAt
    }
    Pillar {
        String id PK
        String slug UK
        String name
        String kind
        String description
        String colour
        String icon
        Int order
        String sponsorOrganisationId FK
        DateTime archivedAt
        DateTime createdAt
        DateTime updatedAt
    }
    PathwayItem {
        String id PK
        String pillarId FK
        String level
        String resourceId FK
        String eventId FK
        String title
        Int order
        DateTime createdAt
        DateTime updatedAt
    }
    MembershipTier {
        String id PK
        String key UK
        String name
        String description
        String eligibility
        Int priceRwf
        Int durationMonths
        Boolean requiresVerification
        String benefits
        String entitlements
        Boolean active
        Boolean selfCheckout
        Boolean isFree
        Int sessionsPerMonth
        Int order
        DateTime createdAt
        DateTime updatedAt
    }
    Membership {
        String id PK
        String userId FK
        String tierId FK
        enum status
        String source
        DateTime startAt
        DateTime endAt
        String organisationId FK
        String paymentId FK
        String grantReason
        String grantedBy
        DateTime createdAt
        DateTime updatedAt
    }
    WaiverCode {
        String id PK
        String code UK
        String kind
        Int value
        Int maxUses
        Int usedCount
        DateTime validFrom
        DateTime validTo
        String tierKeys
        Boolean active
        String createdBy
        DateTime createdAt
        DateTime updatedAt
    }
    Payment {
        String id PK
        String userId FK
        String organisationId FK
        String purpose
        String tierId FK
        String eventId FK
        String registrationId FK
        Int amountRwf
        Int listPriceRwf
        Int discountRwf
        Int creditRwf
        String waiverCodeId FK
        String method
        String provider
        String providerRef
        String idempotencyKey UK
        enum status
        String failureCode
        String failureReason
        String msisdn
        String checkoutUrl
        DateTime expiresAt
        DateTime paidAt
        Int refundedAmountRwf
        DateTime reconciledAt
        String reconciliationStatus
        String note
        String createdBy
        DateTime createdAt
        DateTime updatedAt
    }
    PaymentEvent {
        String id PK
        String paymentId FK
        String provider
        String providerEventId FK
        Boolean signatureValid
        Json payload
        DateTime processedAt
        String processingResult
        DateTime createdAt
        DateTime updatedAt
    }
    Refund {
        String id PK
        String paymentId FK
        Int amountRwf
        String reason
        String status
        String providerRef
        String createdBy
        DateTime createdAt
        DateTime updatedAt
    }
    Receipt {
        String id PK
        String number UK
        Int year
        Int seq
        String paymentId UK
        String userId FK
        Int amountRwf
        Json details
        DateTime issuedAt
        DateTime createdAt
        DateTime updatedAt
    }
    ReconciliationRun {
        String id PK
        DateTime forDate
        String provider
        String status
        Int matched
        Json mismatches
        DateTime createdAt
        DateTime updatedAt
    }
    Organisation {
        String id PK
        String name
        String slug UK
        String types
        String status
        String website
        String country
        String logoKey
        Boolean logoPermission
        DateTime agreementStart
        DateTime agreementEnd
        Int valueCashRwf
        String valueInKind
        String confirmedDomains
        Int seatLimit
        String seatTierKey
        String notes
        DateTime createdAt
        DateTime updatedAt
    }
    OrganisationContact {
        String id PK
        String organisationId FK
        String userId FK
        String name
        String title
        String email
        String phone
        String bio
        String photoKey
        String tags
        Boolean consentToPublish
        DateTime consentAt
        DateTime createdAt
        DateTime updatedAt
    }
    OrganisationSeat {
        String id PK
        String organisationId FK
        String userId FK
        String assignedBy
        DateTime removedAt
        DateTime createdAt
        DateTime updatedAt
    }
    Event {
        String id PK
        String slug UK
        String title
        String summary
        String description
        String type
        String pillarIds
        DateTime startsAt
        DateTime endsAt
        String timeZone
        String venue
        String videoUrl
        Int linkRevealMinutes
        Int capacity
        String audience
        String audienceTierKeys
        Int priceRwf
        Int cpdMinutes
        String coverKey
        String sponsorOrganisationId FK
        String circleId FK
        String status
        String recordingUrl
        String slidesUrl
        String audioUrl
        String recap
        String language
        String prizes
        String rules
        Int teamSizeMax
        DateTime submissionClosesAt
        String results
        DateTime feedbackSentAt
        DateTime attendanceFinalisedAt
        String createdBy
        DateTime createdAt
        DateTime updatedAt
    }
    EventSpeaker {
        String id PK
        String eventId FK
        String contactId FK
        String userId FK
        String name
        String title
        String bio
        String photoKey
        String role
        Int order
        DateTime createdAt
        DateTime updatedAt
    }
    EventRegistration {
        String id PK
        String eventId FK
        String userId FK
        String status
        DateTime waitlistedAt
        String qrToken UK
        DateTime checkedInAt
        String checkedInBy
        String attendanceSource
        String paymentId FK
        Int feedbackRating
        String feedbackText
        DateTime feedbackAt
        String teamName
        String projectUrl
        String projectNote
        DateTime submittedAt
        DateTime createdAt
        DateTime updatedAt
    }
    Circle {
        String id PK
        String slug UK
        String title
        String topic
        String description
        String pillarId FK
        String leadUserId FK
        Int capacity
        String joinMode
        String status
        DateTime startsOn
        DateTime endsOn
        String schedule
        String whatsappLink
        Int cpdMinutesPerSession
        Int completionThresholdPct
        String sponsorOrganisationId FK
        DateTime closedAt
        DateTime createdAt
        DateTime updatedAt
    }
    CircleMembership {
        String id PK
        String circleId FK
        String userId FK
        String status
        String motivation
        String decidedBy
        DateTime decidedAt
        String certificateId FK
        DateTime createdAt
        DateTime updatedAt
    }
    Opportunity {
        String id PK
        String slug UK
        String title
        String organisationName
        String organisationId FK
        String type
        String pillarIds
        String level
        String locationText
        Boolean remote
        Boolean hybrid
        String pay
        String salaryText
        String eligibleCountries
        String country
        String eligibility
        DateTime deadline
        Boolean rolling
        String officialUrl
        String description
        String contact
        String status
        Int sourceTrustLevel
        Json checklist
        String checklistBy
        DateTime checklistAt
        String secondCheckBy
        DateTime secondCheckAt
        Json redFlags
        String verifiedBy
        DateTime verifiedAt
        String rejectionReason
        String submittedBy
        String submittedVia
        Int reportCount
        DateTime publishedAt
        DateTime archivedAt
        DateTime outcomePromptAt
        DateTime createdAt
        DateTime updatedAt
    }
    OpportunityOutcome {
        String id PK
        String userId FK
        String opportunityId FK
        String outcome
        DateTime reportedAt
        DateTime createdAt
        DateTime updatedAt
    }
    RedFlagRule {
        String id PK
        String kind
        String pattern
        String description
        Boolean active
        String createdBy
        DateTime createdAt
        DateTime updatedAt
    }
    SavedItem {
        String id PK
        String userId FK
        String itemType
        String itemId FK
        DateTime remindAt
        DateTime remindedAt
        DateTime createdAt
        DateTime updatedAt
    }
    Resource {
        String id PK
        String slug UK
        String title
        String type
        String summary
        String authors
        String pillarIds
        String tags
        String accessLevel
        String licence
        String fileKey
        String url
        String audioKey
        String status
        DateTime publishedOn
        String createdBy
        DateTime createdAt
        DateTime updatedAt
    }
    IntroductionRequest {
        String id PK
        String requesterId FK
        String recipientId FK
        String reason
        String note
        String status
        DateTime decidedAt
        DateTime createdAt
        DateTime updatedAt
    }
    UserBlock {
        String id PK
        String blockerId FK
        String blockedId FK
        DateTime createdAt
        DateTime updatedAt
    }
    ModerationReport {
        String id PK
        String targetType
        String targetId FK
        String reporterId FK
        String reason
        String details
        String status
        String action
        String actedBy
        DateTime actedAt
        DateTime createdAt
        DateTime updatedAt
    }
    EnforcementAction {
        String id PK
        String userId FK
        String action
        String reason
        DateTime until
        String actedBy
        DateTime createdAt
        DateTime updatedAt
    }
    Certificate {
        String id PK
        String code UK
        String userId FK
        String kind
        String title
        String recipientName
        String eventId FK
        String circleId FK
        String courseId FK
        Int cpdMinutes
        DateTime issuedAt
        DateTime revokedAt
        String revokedReason
        DateTime createdAt
        DateTime updatedAt
    }
    CpdEntry {
        String id PK
        String userId FK
        Int minutes
        String source
        String sourceId FK
        String description
        DateTime occurredAt
        String reason
        String createdBy
        DateTime createdAt
        DateTime updatedAt
    }
    PointsRule {
        String id PK
        String action UK
        Int points
        String description
        Boolean active
        DateTime createdAt
        DateTime updatedAt
    }
    PointsLedger {
        String id PK
        String userId FK
        String action
        Int points
        String refType
        String refId FK
        String reason
        String createdBy
        DateTime createdAt
        DateTime updatedAt
    }
    Notification {
        String id PK
        String userId FK
        String category
        String type
        String title
        String body
        String link
        DateTime readAt
        DateTime createdAt
        DateTime updatedAt
    }
    NotificationPreference {
        String id PK
        String userId FK
        String category
        String channel
        Boolean enabled
        DateTime createdAt
        DateTime updatedAt
    }
    ChannelConsent {
        String id PK
        String userId FK
        String channel
        Boolean granted
        String address
        String wordingVersion
        String source
        DateTime createdAt
        DateTime updatedAt
    }
    ConsentRecord {
        String id PK
        String userId FK
        String purpose
        String version
        Boolean granted
        DateTime createdAt
        DateTime updatedAt
    }
    OutboundMessage {
        String id PK
        String userId FK
        String channel
        String template
        String category
        String toAddress
        String subject
        String body
        Boolean urgent
        String status
        String dedupeKey UK
        DateTime scheduledFor
        DateTime sentAt
        Int attempts
        String error
        String providerRef
        Int costMicroUsd
        Int costRwf
        String pricingCategory
        Json headers
        DateTime createdAt
        DateTime updatedAt
    }
    Announcement {
        String id PK
        String title
        String body
        String channels
        Json segment
        String status
        DateTime scheduledAt
        DateTime sentAt
        Int recipientCount
        String createdBy
        DateTime createdAt
        DateTime updatedAt
    }
    Page {
        String id PK
        String slug UK
        String title
        String body
        String status
        DateTime publishAt
        String seoDescription
        String updatedBy
        DateTime createdAt
        DateTime updatedAt
    }
    NewsArticle {
        String id PK
        String slug UK
        String title
        String summary
        String body
        String pillarIds
        String authorName
        String status
        DateTime publishAt
        String seoDescription
        String updatedBy
        DateTime createdAt
        DateTime updatedAt
    }
    ContactMessage {
        String id PK
        String name
        String email
        String subject
        String message
        String status
        DateTime createdAt
        DateTime updatedAt
    }
    DataSubjectRequest {
        String id PK
        String userId FK
        String type
        String status
        DateTime dueAt
        DateTime completedAt
        String outcome
        String handledBy
        String notes
        DateTime createdAt
        DateTime updatedAt
    }
    ImportJob {
        String id PK
        String kind
        Boolean dryRun
        String fileName
        String status
        Int created
        Int updated
        Int rejected
        Json report
        String createdBy
        DateTime createdAt
        DateTime updatedAt
    }
    AuditLog {
        String id PK
        String actorId FK
        String action
        String entity
        String entityId FK
        Json before
        Json after
        String ipHash
        DateTime createdAt
        DateTime updatedAt
    }
    Setting {
        String key PK
        Json value
        String updatedBy
        DateTime createdAt
        DateTime updatedAt
    }
    FileObject {
        String id PK
        String key UK
        String ownerId FK
        String purpose
        String contentType
        Int size
        DateTime deletedAt
        DateTime createdAt
        DateTime updatedAt
    }
    AnalyticsEvent {
        String id PK
        String userId FK
        String name
        Json props
        DateTime createdAt
        DateTime updatedAt
    }
    JobFailure {
        String id PK
        String queue
        String jobName
        String error
        Json payload
        DateTime resolvedAt
        DateTime createdAt
        DateTime updatedAt
    }
    TeamMember {
        String id PK
        String name
        String role
        String bio
        String photoKey
        Int order
        Boolean published
        DateTime createdAt
        DateTime updatedAt
    }
    FaqItem {
        String id PK
        String question
        String answer
        String placements
        Int order
        Boolean published
        DateTime createdAt
        DateTime updatedAt
    }
    NewsletterSubscriber {
        String id PK
        String email UK
        String topics
        String status
        String confirmTokenHash UK
        String unsubscribeTokenHash UK
        String consentText
        DateTime consentAt
        DateTime confirmedAt
        DateTime unsubscribedAt
        String source
        DateTime createdAt
        DateTime updatedAt
    }
    MemberSession {
        String id PK
        String userId FK
        String kind
        String topic
        String preferredTimes
        String status
        String monthKey
        DateTime scheduledAt
        String meetingUrl
        String staffNote
        String handledBy
        DateTime handledAt
        DateTime createdAt
        DateTime updatedAt
    }
    Story {
        String id PK
        String slug UK
        String userId FK
        String name
        String role
        String photoKey
        Boolean useProfilePhoto
        String pillarIds
        String outcome
        String quote
        String body
        String consentSource
        DateTime consentAt
        String consentNote
        DateTime consentWithdrawnAt
        String status
        Boolean featured
        DateTime publishedAt
        String reviewedBy
        String reviewNote
        DateTime createdAt
        DateTime updatedAt
    }
    Course {
        String id PK
        String slug UK
        String title
        String summary
        String description
        String pillarIds
        String level
        String accessLevel
        Int estimatedMinutes
        Int cpdMinutes
        Int passMark
        String status
        DateTime publishedAt
        String createdBy
        String coverKey
        String outcomes
        String audience
        Boolean certificateEnabled
        String certificateRule
        Boolean isDemo
        DateTime createdAt
        DateTime updatedAt
    }
    CourseLesson {
        String id PK
        String courseId FK
        Int order
        String title
        String body
        Int minutes
        String videoUrl
        Int videoMb
        String notesKey
        Int notesBytes
        String moduleId FK
        String kind
        Boolean required
        String youtubeId FK
        String videoSummary
        String keyPoints
        String videoStatus
        DateTime videoCheckedAt
        Int passMark
        Int maxAttempts
        Int timeLimitMinutes
        String submissionTypes
        DateTime dueAt
        Int maxPoints
        Json rubric
        Boolean allowResubmit
        DateTime createdAt
        DateTime updatedAt
    }
    CourseModule {
        String id PK
        String courseId FK
        Int order
        String title
        DateTime createdAt
        DateTime updatedAt
    }
    LessonProgress {
        String id PK
        String lessonId FK
        String userId FK
        DateTime completedAt
        Int videoSeconds
        Int videoPercent
        DateTime createdAt
        DateTime updatedAt
    }
    CourseInstructor {
        String courseId FK
        String userId FK
        DateTime createdAt
    }
    CourseQuestion {
        String id PK
        String courseId FK
        String lessonId FK
        Int order
        String prompt
        String type
        String options
        Int correctIndex
        String acceptedAnswers
        String explanation
        DateTime createdAt
        DateTime updatedAt
    }
    CourseEnrolment {
        String id PK
        String courseId FK
        String userId FK
        String completedLessonIds
        String lastLessonId FK
        Int bestScore
        DateTime passedAt
        Boolean isPreview
        DateTime startedAt
        DateTime updatedAt
    }
    CourseAttempt {
        String id PK
        String courseId FK
        String userId FK
        Int answers
        Json written
        Int score
        Boolean passed
        DateTime createdAt
    }
    QuizAttempt {
        String id PK
        String lessonId FK
        String userId FK
        Json answers
        DateTime startedAt
        DateTime deadlineAt
        DateTime submittedAt
        Boolean autoSubmitted
        Boolean needsMarking
        Json marks
        DateTime markedAt
        String markedBy
        String feedback
        Int score
        Boolean passed
    }
    AssignmentSubmission {
        String id PK
        String lessonId FK
        String userId FK
        Int version
        String status
        String text
        String link
        DateTime submittedAt
        DateTime reviewedAt
        String reviewedBy
        String feedback
        Int grade
        Int rubricScores
        DateTime createdAt
        DateTime updatedAt
    }
    AssignmentFile {
        String id PK
        String submissionId FK
        String key
        String name
        String contentType
        Int bytes
        DateTime createdAt
    }
    AssignmentSubmission ||--o{ AssignmentFile : "submission"
    Circle ||--o{ CircleMembership : "circle"
    Course ||--o{ CourseAttempt : "course"
    Course ||--o{ CourseEnrolment : "course"
    Course ||--o{ CourseInstructor : "course"
    Course ||--o{ CourseLesson : "course"
    Course ||--o{ CourseModule : "course"
    Course ||--o{ CourseQuestion : "course"
    CourseLesson ||--o{ AssignmentSubmission : "lesson"
    CourseLesson ||--o{ CourseQuestion : "lesson"
    CourseLesson ||--o{ LessonProgress : "lesson"
    CourseLesson ||--o{ QuizAttempt : "lesson"
    CourseModule ||--o{ CourseLesson : "module"
    Event ||--o{ EventRegistration : "event"
    Event ||--o{ EventSpeaker : "event"
    Opportunity ||--o{ OpportunityOutcome : "opportunity"
    Organisation ||--o{ OrganisationContact : "organisation"
    Organisation ||--o{ OrganisationSeat : "organisation"
    Payment ||--o{ PaymentEvent : "payment"
    Payment ||--o{ Receipt : "payment"
    Payment ||--o{ Refund : "payment"
    Pillar ||--o{ PathwayItem : "pillar"
    User ||--o{ AssignmentSubmission : "user"
    User ||--o{ AuthIdentity : "user"
    User ||--o{ Certificate : "user"
    User ||--o{ ChannelConsent : "user"
    User ||--o{ CircleMembership : "user"
    User ||--o{ ConsentRecord : "user"
    User ||--o{ CourseAttempt : "user"
    User ||--o{ CourseEnrolment : "user"
    User ||--o{ CourseInstructor : "user"
    User ||--o{ CpdEntry : "user"
    User ||--o{ EventRegistration : "user"
    User ||--o{ IntroductionRequest : "recipient"
    User ||--o{ IntroductionRequest : "requester"
    User ||--o{ LessonProgress : "user"
    User ||--o{ MemberProfile : "user"
    User ||--o{ Membership : "user"
    User ||--o{ Notification : "user"
    User ||--o{ NotificationPreference : "user"
    User ||--o{ OpportunityOutcome : "user"
    User ||--o{ OrganisationSeat : "user"
    User ||--o{ Payment : "user"
    User ||--o{ PointsLedger : "user"
    User ||--o{ QuizAttempt : "user"
    User ||--o{ SavedItem : "user"
    User ||--o{ Session : "user"
    User ||--o{ UserRole : "user"
    User ||--o{ VerificationRequest : "user"
```
