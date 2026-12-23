'use client';
import { useState } from 'react';
import { call, useApi } from '@/lib/client-api';
import { builder as b } from '@/i18n/en/learn-builder';
import { t } from '@/i18n';
import { hours } from '@/lib/format';
import { Alert } from '@/components/ui';
import { SpecForm, type FieldSpec } from '@/components/admin/kit';
import { courseFields } from '@/components/admin/course-specs';
import type { Pillar } from '@/lib/types';
import { courseBody, type BCourse } from './types';
import { RichText } from './rich-text';

const STAFF_ONLY = ['accessLevel', 'cpdMinutes'];

/** Course details. Status is set from the publish panel; instructors cannot change who can take the course or its CPD hours. */
export function CourseDetails({ course, reload }: { course: BCourse; reload: () => Promise<unknown> }) {
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  const [saved, setSaved] = useState(false);
  // The course description gets the same editor as lessons, instead of raw HTML in a text box.
  const [description, setDescription] = useState(course.description ?? '');
  const fields: FieldSpec[] = [
    ...courseFields(pillars)
      .filter((f) => f.name !== 'status' && (course.canPublish || !STAFF_ONLY.includes(f.name)))
      .map((f): FieldSpec => (f.name === 'description' ? { ...f, type: 'slot', render: () => <RichText label={f.label} value={description} onChange={setDescription} max={20_000} minRows={5} /> } : f)),
    { name: 'certificateRule', label: b.certificateRule, type: 'select', options: Object.entries(b.certificateRules).map(([value, label]) => ({ value, label })) },
  ];
  return (
    <section aria-label={b.tabs.details} className="rounded-3xl border border-forest-100/80 bg-white p-4 sm:p-6">
      {saved && <Alert tone="success">{t.admin.common.saved}</Alert>}
      {!course.canPublish && (
        <p className="mb-4 rounded-2xl bg-paper p-3 text-sm text-sage-700">
          <strong className="text-forest-900">{b.staffOnly}: </strong>
          {b.staffOnlyHint} {b.staffOnlyNow(t.learn.admin.f.accessOpts[course.accessLevel] ?? course.accessLevel, hours(course.cpdMinutes))}
        </p>
      )}
      <SpecForm
        key={course.updatedAt}
        fields={fields}
        initial={course as unknown as Record<string, unknown>}
        keep={['status', ...STAFF_ONLY]}
        onSubmit={async (body) => {
          await call('PUT', `/admin/courses/${course.id}`, courseBody(course, { ...body, description }));
          setSaved(true);
          await reload();
        }}
      />
    </section>
  );
}
