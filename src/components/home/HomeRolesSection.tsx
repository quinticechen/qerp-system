import { usePublicPage } from '@/hooks/usePublicPage';
import { Reveal } from './Reveal';
import { ROLES } from './homeContent';

/** The four member roles, shown under the features. */
export function HomeRolesSection() {
  const { t } = usePublicPage();
  return (
    <Reveal className="mt-16 rounded-2xl bg-white p-8 ring-1 ring-slate-200/70">
      <h3 className="text-xl font-semibold text-slate-900">{t('features.rolesTitle')}</h3>
      <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {ROLES.map((role) => (
          <div key={role} className="border-l-2 border-indigo-200 pl-4">
            <dt className="font-semibold text-slate-900">{t(`features.roles.${role}.name`)}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-slate-600">{t(`features.roles.${role}.body`)}</dd>
          </div>
        ))}
      </dl>
    </Reveal>
  );
}
