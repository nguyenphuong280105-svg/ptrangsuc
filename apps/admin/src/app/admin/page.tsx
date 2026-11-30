import { redirect } from 'next/navigation';
import { AdminControlPanel } from '../AdminControlPanel';
import { getAdminSession } from '../../lib/admin-session';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login?redirect=%2Fadmin');
  return (
    <AdminControlPanel
      adminRole={admin.role}
      adminName={admin.fullName}
      initialMustChangePassword={Boolean(admin.mustChangePassword)}
    />
  );
}
