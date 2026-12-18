'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, Card, Input, Select, TextArea } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

export interface Profile {
  firstName: string;
  lastName: string;
  headline: string | null;
  organisation: string | null;
  jobTitle: string | null;
  country: string | null;
  city: string | null;
  bio: string | null;
  skills: string[];
  goals: string[];
  pillarIds: string[];
  education: string | null;
  linkedinUrl: string | null;
  languages: string[];
  careerStage: string | null;
  graduationYear: number | null;
  mentorStatus: string;
  mentorTopics: string[];
  mentorMonthlyCap: number;
  directoryVisible?: boolean;
  completeness: number;
}

const list = (v: FormDataEntryValue | null) =>
  String(v ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
const str = (v: FormDataEntryValue | null) => String(v ?? '').trim() || null;

export function ProfileForm({ p, pillars }: { p: Profile; pillars: { id: string; name: string }[] }) {
  const s = t.member.profile;
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [ok, setOk] = useState(false);
  return (
    <form
      className="mt-6"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setOk(false);
        void run(async () => {
          await call('PUT', '/me/profile', {
            firstName: str(f.get('firstName')),
            lastName: str(f.get('lastName')),
            headline: str(f.get('headline')),
            organisation: str(f.get('organisation')),
            jobTitle: str(f.get('jobTitle')),
            country: str(f.get('country')),
            city: str(f.get('city')),
            bio: str(f.get('bio')),
            skills: list(f.get('skills')),
            goals: list(f.get('goals')),
            pillarIds: f.getAll('pillarIds').map(String),
            education: str(f.get('education')),
            linkedinUrl: str(f.get('linkedinUrl')) ?? '',
            languages: list(f.get('languages')),
            careerStage: str(f.get('careerStage')),
            graduationYear: f.get('graduationYear') ? Number(f.get('graduationYear')) : null,
          });
          setOk(true);
          router.refresh();
        });
      }}
    >
      {error && (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Input
          name="firstName"
          label={s.firstName}
          defaultValue={p.firstName}
          required
          error={fields.firstName}
        />
        <Input
          name="lastName"
          label={s.lastName}
          defaultValue={p.lastName}
          required
          error={fields.lastName}
        />
      </div>
      <Input
        name="headline"
        label={s.headline}
        placeholder={s.headlinePlaceholder}
        defaultValue={p.headline ?? ''}
        maxLength={140}
      />
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Input name="organisation" label={s.organisation} defaultValue={p.organisation ?? ''} />
        <Input name="jobTitle" label={s.jobTitle} defaultValue={p.jobTitle ?? ''} />
        <Input name="country" label={s.country} defaultValue={p.country ?? ''} />
        <Input name="city" label={s.city} defaultValue={p.city ?? ''} />
        <Select
          name="careerStage"
          label={s.stage}
          defaultValue={p.careerStage ?? ''}
          options={[
            { value: '', label: t.common.none },
            ...Object.entries(t.labels.careerStage).map(([value, label]) => ({ value, label })),
          ]}
        />
        <Input
          name="graduationYear"
          type="number"
          inputMode="numeric"
          min={1950}
          max={2100}
          label={s.gradYear}
          defaultValue={p.graduationYear ?? ''}
        />
      </div>
      <TextArea name="bio" label={s.bio} defaultValue={p.bio ?? ''} maxLength={1200} rows={4} />
      <fieldset className="mb-4">
        <legend className="mb-1 text-sm font-semibold">{s.pillars}</legend>
        <div className="grid gap-1 sm:grid-cols-2">
          {pillars.map((x) => (
            <label key={x.id} className="flex min-h-10 items-center gap-2">
              <input
                type="checkbox"
                name="pillarIds"
                value={x.id}
                defaultChecked={p.pillarIds.includes(x.id)}
                className="size-5 accent-forest-500"
              />
              {x.name}
            </label>
          ))}
        </div>
        {fields.pillarIds && <p className="text-sm font-semibold text-red-700">{fields.pillarIds}</p>}
      </fieldset>
      <Input name="skills" label={s.skills} defaultValue={p.skills.join(', ')} />
      <Input name="goals" label={s.goals} defaultValue={p.goals.join(', ')} />
      <Input name="education" label={s.education} defaultValue={p.education ?? ''} />
      <Input
        name="linkedinUrl"
        type="url"
        label={s.linkedin}
        placeholder="https://www.linkedin.com/in/..."
        defaultValue={p.linkedinUrl ?? ''}
        error={fields.linkedinUrl}
      />
      <Input name="languages" label={s.languages} defaultValue={p.languages.join(', ')} />
      {ok && (
        <div className="mb-3">
          <Alert tone="success">{s.saved}</Alert>
        </div>
      )}
      <Button type="submit" busy={busy}>
        {t.common.save}
      </Button>
    </form>
  );
}

export function PhotoForm({ url, name }: { url: string | null; name: string }) {
  const s = t.member.profile;
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-4">
        {url ? (
          <img src={url} alt={name} className="keep size-16 rounded-full object-cover" />
        ) : (
          <span className="inline-flex size-16 items-center justify-center rounded-full bg-forest-500 text-xl font-bold text-terracotta-500">
            {name[0]}
          </span>
        )}
        <div className="flex-1">
          <label className="block text-sm font-semibold" htmlFor="photo">
            {s.photo}
          </label>
          <p className="text-xs text-sage-500">{s.photoHint}</p>
          <input
            id="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="mt-1 block text-sm"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const fd = new FormData();
              fd.append('file', file);
              void run(async () => {
                await call('POST', '/me/photo', fd);
                router.refresh();
              });
            }}
          />
        </div>
        {url && (
          <Button
            variant="ghost"
            busy={busy}
            onClick={() =>
              run(async () => {
                await call('DELETE', '/me/photo');
                router.refresh();
              })
            }
          >
            {s.removePhoto}
          </Button>
        )}
      </div>
      {error && <Alert tone="error">{error}</Alert>}
    </Card>
  );
}

export function MentorForm({
  status,
  topics,
  cap,
  listed,
}: {
  status: string;
  topics: string[];
  cap: number;
  listed: boolean;
}) {
  const s = t.member.profile;
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  return (
    <div id="mentor" className="mt-8 scroll-mt-28">
      <Card>
        <h2 className="display text-lg">{s.mentorTitle}</h2>
        {status !== 'none' && <p className="mt-1 font-semibold text-green-700">{s.mentorStatus[status]}</p>}
        {status === 'approved' && (
          <p className="mt-2 text-sm text-sage-700">
            {listed ? s.mentorListed : s.mentorHidden}{' '}
            <a href={listed ? '/mentorship' : '/me/privacy'} className="font-bold">
              {listed ? s.mentorSeeList : s.mentorPrivacy}
            </a>
          </p>
        )}
        {(status === 'none' || status === 'rejected') && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void run(async () => {
                await call('POST', '/me/mentor', {
                  topics: list(f.get('topics')),
                  monthlyCap: Number(f.get('cap')),
                });
                router.refresh();
              });
            }}
          >
            <p className="mb-3 text-sm text-sage-600">{s.mentorBody}</p>
            {error && <Alert tone="error">{error}</Alert>}
            <Input name="topics" label={s.mentorTopics} defaultValue={topics.join(', ')} required />
            <Input name="cap" type="number" min={1} max={20} label={s.mentorCap} defaultValue={cap} />
            <Button type="submit" busy={busy}>
              {s.mentorApply}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
