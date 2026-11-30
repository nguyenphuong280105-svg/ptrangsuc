import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '../../../lib/admin-session';

export const dynamic = 'force-dynamic';

export default async function ProtectedAdminFallbackPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  notFound();
}
