"use client";

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatKoreaDateTime } from '@/lib/dateFormat';

type AdminUser = {
  id: number;
  email: string;
  username: string;
  createdAt: string;
  updatedAt: string;
};

type AdminUsersTableProps = {
  users: AdminUser[];
};

export default function AdminUsersTable({ users }: AdminUsersTableProps) {
  const router = useRouter();
  const [editingNames, setEditingNames] = useState<Record<number, string>>(
    Object.fromEntries(users.map((user) => [user.id, user.username])),
  );
  const [busyId, setBusyId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const updateUsername = async (user: AdminUser) => {
    const username = (editingNames[user.id] || '').trim();
    setBusyId(user.id);
    setMessage(null);

    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '닉네임을 변경하지 못했습니다.');
      }

      setMessage(`${user.email} 회원의 닉네임을 변경했습니다.`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '닉네임을 변경하지 못했습니다.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleSelected = (userId: number) => {
    setSelectedIds((ids) => (ids.includes(userId) ? ids.filter((id) => id !== userId) : [...ids, userId]));
  };

  const deleteSelectedUsers = async () => {
    if (selectedIds.length === 0) {
      setMessage('선택된 회원이 없습니다.');
      return;
    }
    const confirmed = window.confirm(`선택한 회원 ${selectedIds.length}명을 삭제할까요? 이 작업은 되돌릴 수 없습니다.`);
    if (!confirmed) return;

    setMessage(null);
    try {
      const response = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || '회원을 삭제하지 못했습니다.');
      setMessage(`회원 ${payload.count}명을 삭제했습니다.`);
      setSelectedIds([]);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '회원을 삭제하지 못했습니다.');
    }
  };

  const deleteUser = async (user: AdminUser) => {
    const confirmed = window.confirm(`${user.username} 회원을 삭제할까요? 이 작업은 되돌릴 수 없습니다.`);
    if (!confirmed) return;

    setBusyId(user.id);
    setMessage(null);

    try {
      const response = await fetch(`/api/admin/users/${user.id}`, { method: 'DELETE' });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '회원을 삭제하지 못했습니다.');
      }

      setMessage(`${user.username} 회원을 삭제했습니다.`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '회원을 삭제하지 못했습니다.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center">
        <h2 className="text-xl font-extrabold">가입 회원 목록</h2>
        <button
          onClick={deleteSelectedUsers}
          disabled={selectedIds.length === 0}
          className="w-fit rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 disabled:text-slate-300"
        >
          선택 삭제 ({selectedIds.length})
        </button>
      </div>

      {message && (
        <div className="mx-6 mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {message}
        </div>
      )}

      {users.length === 0 ? (
        <div className="px-6 py-16 text-center text-sm text-slate-500">
          아직 가입한 회원이 없습니다.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === users.length}
                    onChange={(event) => setSelectedIds(event.target.checked ? users.map((user) => user.id) : [])}
                  />
                </th>
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3">닉네임</th>
                <th className="px-6 py-3">이메일</th>
                <th className="px-6 py-3">가입일</th>
                <th className="px-6 py-3">최근 수정</th>
                <th className="px-6 py-3">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <input type="checkbox" checked={selectedIds.includes(user.id)} onChange={() => toggleSelected(user.id)} />
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-500">{user.id}</td>
                  <td className="px-6 py-4">
                    <input
                      value={editingNames[user.id] ?? user.username}
                      onChange={(event) =>
                        setEditingNames((names) => ({
                          ...names,
                          [user.id]: event.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-bold"
                    />
                  </td>
                  <td className="px-6 py-4 text-slate-700">{user.email}</td>
                  <td className="px-6 py-4 text-slate-600">
                    {formatKoreaDateTime(user.createdAt)}
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {formatKoreaDateTime(user.updatedAt)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => updateUsername(user)}
                        disabled={busyId === user.id}
                        className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
                      >
                        저장
                      </button>
                      <button
                        onClick={() => deleteUser(user)}
                        disabled={busyId === user.id}
                        className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50 disabled:text-slate-300"
                      >
                        삭제
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
