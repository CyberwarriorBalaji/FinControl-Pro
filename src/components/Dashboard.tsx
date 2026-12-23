'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Trash2,
  LogOut,
  PlusCircle,
  Shield,
  Download,
  UserPlus,
  Globe,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { t } from '@/lib/i18n';
import { exportToExcel, exportToPdf, exportToDocx } from '@/lib/exporters';
import type {
  AuditLog,
  FinanceSummary,
  Language,
  Transaction,
  TransactionType,
  UserProfile,
} from '@/types/finance';

interface DashboardProps {
  profile: UserProfile;
  lang: Language;
  onLangChange: (lang: Language) => void;
  onSignOut: () => void;
}

export default function Dashboard({
  profile,
  lang,
  onLangChange,
  onSignOut,
}: DashboardProps) {
  const supabase = createClient();
  const isAdmin = profile.role === 'admin';
  const [tab, setTab] = useState<'dashboard' | 'admin'>('dashboard');

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<FinanceSummary>({
    totalIncome: 0,
    totalRent: 0,
    totalExpense: 0,
    calculatedRent: 0,
    rentPercentage: 10,
    balance: 0,
    count: 0,
  });
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [rentPctInput, setRentPctInput] = useState('10');

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('income');
  const [category, setCategory] = useState('General');
  const [occurredOn, setOccurredOn] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'user' | 'admin'>('user');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [txRes, sumRes] = await Promise.all([
        fetch('/api/transactions'),
        fetch('/api/summary'),
      ]);
      const txJson = await txRes.json();
      const sumJson = await sumRes.json();
      if (!txRes.ok || !sumRes.ok) {
        throw new Error(txJson.error || sumJson.error || 'Failed to load data.');
      }
      setTransactions(txJson.data ?? []);
      setSummary(sumJson.data);
      setRentPctInput(String(sumJson.data?.rentPercentage ?? 10));

      if (isAdmin) {
        const [uRes, lRes] = await Promise.all([
          fetch('/api/admin/users'),
          fetch('/api/admin/logs'),
        ]);
        if (uRes.ok) {
          const uJson = await uRes.json();
          setUsers(uJson.data ?? []);
        }
        if (lRes.ok) {
          const lJson = await lRes.json();
          setAuditLogs(lJson.data ?? []);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddTx(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    const res = await fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        amount: Number(amount),
        type,
        category,
        occurred_on: occurredOn,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Error adding transaction');
      return;
    }
    setTitle('');
    setAmount('');
    await loadData();
  }

  async function handleDeleteTx(id: string) {
    const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      setError('Could not delete transaction.');
      return;
    }
    await loadData();
  }

  async function handleAddUser(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: newUserName,
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Could not add user.');
      return;
    }
    setNewUserName('');
    setNewUserEmail('');
    setNewUserPassword('');
    setStatusMsg('User added successfully.');
    await loadData();
  }

  async function handleDeleteUser(id: string) {
    if (!confirm(t(lang, 'confirmDeleteUser'))) return;
    const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Could not delete user.');
      return;
    }
    await loadData();
  }

  async function handleUpdateRentPct(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rent_percentage: Number(rentPctInput) }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Could not update rent percentage.');
      return;
    }
    setStatusMsg(`Rent percentage updated to ${rentPctInput}%`);
    await loadData();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    onSignOut();
  }

  const fmt = (n: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(n);

  const exportProps = (scope: 'income_rent' | 'full') => ({
    lang,
    scope,
    transactions,
    users,
    auditLogs,
    rentPercentage: summary.rentPercentage,
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t(lang, 'appName')}</h1>
          <p className="text-sm text-gray-500">
            {profile.email} ({isAdmin ? t(lang, 'admin') : t(lang, 'standardUser')})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onLangChange(lang === 'en' ? 'ta' : 'en')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <Globe className="w-4 h-4" />
            {lang === 'en' ? 'தமிழ்' : 'English'}
          </button>

          {isAdmin && (
            <button
              onClick={() => setTab(tab === 'dashboard' ? 'admin' : 'dashboard')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border ${
                tab === 'admin'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              <Shield className="w-4 h-4" />
              {tab === 'admin' ? t(lang, 'dashboard') : t(lang, 'adminPanel')}
            </button>
          )}

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <LogOut className="w-4 h-4" />
            {t(lang, 'signOut')}
          </button>
        </div>
      </header>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg">
          {statusMsg}
        </div>
      )}

      {tab === 'dashboard' && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-white rounded-xl border border-gray-200">
              <p className="text-sm text-gray-500">{t(lang, 'totalIncome')}</p>
              <p className="text-xl font-semibold text-green-600 mt-1">
                {fmt(summary.totalIncome)}
              </p>
            </div>
            <div className="p-5 bg-white rounded-xl border border-gray-200">
              <p className="text-sm text-gray-500">
                {t(lang, 'calculatedRent')} ({summary.rentPercentage}%)
              </p>
              <p className="text-xl font-semibold text-amber-600 mt-1">
                {fmt(summary.calculatedRent)}
              </p>
            </div>
            <div className="p-5 bg-white rounded-xl border border-gray-200">
              <p className="text-sm text-gray-500">{t(lang, 'totalRent')}</p>
              <p className="text-xl font-semibold text-blue-600 mt-1">
                {fmt(summary.totalRent)}
              </p>
            </div>
            <div className="p-5 bg-white rounded-xl border border-gray-200">
              <p className="text-sm text-gray-500">{t(lang, 'balance')}</p>
              <p className="text-xl font-semibold text-gray-900 mt-1">
                {fmt(summary.balance)}
              </p>
            </div>
          </section>

          <section className="p-6 bg-white rounded-xl border border-gray-200">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-blue-600" />
              {t(lang, 'addTransaction')}
            </h2>
            <form
              onSubmit={handleAddTx}
              className="grid grid-cols-1 md:grid-cols-6 gap-3"
            >
              <input
                type="text"
                required
                placeholder={t(lang, 'title')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="md:col-span-2 px-3 py-2 border border-gray-300 rounded-lg"
              />
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                placeholder={t(lang, 'amount')}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TransactionType)}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="income">{t(lang, 'income')}</option>
                <option value="rent">{t(lang, 'rent')}</option>
                <option value="expense">{t(lang, 'expense')}</option>
              </select>
              <input
                type="text"
                placeholder={t(lang, 'category')}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
              <input
                type="date"
                value={occurredOn}
                onChange={(e) => setOccurredOn(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
              <button
                type="submit"
                className="md:col-span-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
              >
                {t(lang, 'save')}
              </button>
            </form>
          </section>

          <section className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b text-gray-600">
                <tr>
                  <th className="px-4 py-3">{t(lang, 'date')}</th>
                  <th className="px-4 py-3">{t(lang, 'user')}</th>
                  <th className="px-4 py-3">{t(lang, 'title')}</th>
                  <th className="px-4 py-3">{t(lang, 'type')}</th>
                  <th className="px-4 py-3 text-right">{t(lang, 'amount')}</th>
                  <th className="px-4 py-3 text-right">{t(lang, 'action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                      {t(lang, 'loading')}
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                      {t(lang, 'noData')}
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-4 py-3 text-gray-600">{tx.occurred_on}</td>
                      <td className="px-4 py-3 text-gray-600">{tx.user_email}</td>
                      <td className="px-4 py-3 font-medium">{tx.title}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            tx.type === 'income'
                              ? 'bg-green-100 text-green-700'
                              : tx.type === 'rent'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {t(lang, tx.type)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {fmt(Number(tx.amount))}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDeleteTx(tx.id)}
                          className="text-gray-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        </>
      )}

      {isAdmin && tab === 'admin' && (
        <div className="space-y-6">
          {/* Rent Percentage & Downloads */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="p-6 bg-white rounded-xl border border-gray-200">
              <h2 className="text-lg font-semibold mb-3">{t(lang, 'settings')}</h2>
              <form onSubmit={handleUpdateRentPct} className="flex gap-3">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  required
                  value={rentPctInput}
                  onChange={(e) => setRentPctInput(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
                >
                  {t(lang, 'updateRentPct')}
                </button>
              </form>
            </section>

            <section className="p-6 bg-white rounded-xl border border-gray-200 space-y-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Download className="w-5 h-5 text-blue-600" />
                {t(lang, 'exports')}
              </h2>
              <div className="space-y-2">
                <p className="text-xs font-medium text-gray-500">
                  {t(lang, 'downloadIncomeRent')}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => exportToExcel(exportProps('income_rent'))}
                    className="px-3 py-1.5 text-xs bg-green-600 text-white rounded-lg"
                  >
                    {t(lang, 'excel')}
                  </button>
                  <button
                    onClick={() => exportToPdf(exportProps('income_rent'))}
                    className="px-3 py-1.5 text-xs bg-red-600 text-white rounded-lg"
                  >
                    {t(lang, 'pdf')}
                  </button>
                  <button
                    onClick={() => exportToDocx(exportProps('income_rent'))}
                    className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded-lg"
                  >
                    {t(lang, 'word')}
                  </button>
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t">
                <p className="text-xs font-medium text-gray-500">
                  {t(lang, 'downloadFullSystem')}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => exportToExcel(exportProps('full'))}
                    className="px-3 py-1.5 text-xs bg-green-700 text-white rounded-lg"
                  >
                    {t(lang, 'excel')}
                  </button>
                  <button
                    onClick={() => exportToPdf(exportProps('full'))}
                    className="px-3 py-1.5 text-xs bg-red-700 text-white rounded-lg"
                  >
                    {t(lang, 'pdf')}
                  </button>
                  <button
                    onClick={() => exportToDocx(exportProps('full'))}
                    className="px-3 py-1.5 text-xs bg-blue-700 text-white rounded-lg"
                  >
                    {t(lang, 'word')}
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Add User */}
          <section className="p-6 bg-white rounded-xl border border-gray-200">
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-blue-600" />
              {t(lang, 'addUser')}
            </h2>
            <form
              onSubmit={handleAddUser}
              className="grid grid-cols-1 md:grid-cols-5 gap-3"
            >
              <input
                type="text"
                placeholder={t(lang, 'fullName')}
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
              <input
                type="email"
                required
                placeholder={t(lang, 'email')}
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder={t(lang, 'password')}
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as 'user' | 'admin')}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="user">{t(lang, 'standardUser')}</option>
                <option value="admin">{t(lang, 'admin')}</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                {t(lang, 'addUser')}
              </button>
            </form>
          </section>

          {/* Users Table */}
          <section className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
            <h2 className="text-lg font-semibold px-4 pt-4 pb-2">{t(lang, 'users')}</h2>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b text-gray-600">
                <tr>
                  <th className="px-4 py-3">{t(lang, 'fullName')}</th>
                  <th className="px-4 py-3">{t(lang, 'email')}</th>
                  <th className="px-4 py-3">{t(lang, 'role')}</th>
                  <th className="px-4 py-3 text-right">{t(lang, 'action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium">{u.full_name}</td>
                    <td className="px-4 py-3 text-gray-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          u.role === 'admin'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {u.role === 'admin' ? t(lang, 'admin') : t(lang, 'standardUser')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.id !== profile.id && (
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Audit Logs */}
          <section className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
            <h2 className="text-lg font-semibold px-4 pt-4 pb-2">
              {t(lang, 'auditLogs')}
            </h2>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b text-gray-600">
                <tr>
                  <th className="px-4 py-3">{t(lang, 'date')}</th>
                  <th className="px-4 py-3">{t(lang, 'user')}</th>
                  <th className="px-4 py-3">{t(lang, 'action')}</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {new Date(l.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">{l.actor_email}</td>
                    <td className="px-4 py-3 font-medium">{l.action}</td>
                    <td className="px-4 py-3 text-gray-600">{l.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
}
