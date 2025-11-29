import React, { useEffect, useState } from 'react';

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  gender?: string | null;
  phone?: string | null;
  createdAt?: string;
}

const AdminUsersPage: React.FC = () => {
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const pageSize = 25;

  const fetchPage = async (p: number) => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(`http://localhost:5000/api/admin/users?limit=${pageSize}&offset=${p * pageSize}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to load users');
      }
      const mapped: AdminUserRow[] = (data.data || []).map((u: any) => ({
        id: u.id,
        name: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
        email: u.email,
        role: u.role,
        gender: u.gender,
        phone: u.phone,
        createdAt: (u.createdAt || '').slice(0,10),
      }));
      setRows(mapped);
      setTotal(data.total || 0);
      setPage(p);
    } catch (e: any) {
      setError(e?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPage(0); /* eslint-disable-next-line */ }, []);

  const pageCount = Math.ceil(total / pageSize) || 1;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Admin • Users</h1>
          <div className="text-sm text-gray-500">Total: {total}</div>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-600">
                  <th className="text-left px-4 py-2">Name</th>
                  <th className="text-left px-4 py-2">Email</th>
                  <th className="text-left px-4 py-2">Role</th>
                  <th className="text-left px-4 py-2">Gender</th>
                  <th className="text-left px-4 py-2">Phone</th>
                  <th className="text-left px-4 py-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td className="px-4 py-6" colSpan={6}>Loading…</td></tr>
                ) : error ? (
                  <tr><td className="px-4 py-6 text-red-600" colSpan={6}>{error}</td></tr>
                ) : rows.length === 0 ? (
                  <tr><td className="px-4 py-6 text-gray-500" colSpan={6}>No users found.</td></tr>
                ) : rows.map(r => (
                  <tr key={r.id} className="border-t">
                    <td className="px-4 py-2">{r.name || '—'}</td>
                    <td className="px-4 py-2">{r.email}</td>
                    <td className="px-4 py-2 capitalize">{r.role}</td>
                    <td className="px-4 py-2 capitalize">{r.gender || '—'}</td>
                    <td className="px-4 py-2">{r.phone || '—'}</td>
                    <td className="px-4 py-2">{r.createdAt || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50">
            <button disabled={page<=0 || loading} onClick={() => fetchPage(page-1)} className={`px-3 py-1.5 rounded border ${page<=0 || loading ? 'opacity-50 cursor-not-allowed' : 'hover:border-purple-400'}`}>Prev</button>
            <div className="text-sm text-gray-500">Page {page+1} / {pageCount}</div>
            <button disabled={(page+1)>=pageCount || loading} onClick={() => fetchPage(page+1)} className={`px-3 py-1.5 rounded border ${(page+1)>=pageCount || loading ? 'opacity-50 cursor-not-allowed' : 'hover:border-purple-400'}`}>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminUsersPage;
