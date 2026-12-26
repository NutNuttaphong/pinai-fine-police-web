import { FormEvent, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Database,
  FileText,
  Gavel,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { apiFetch } from '../shared/api/http';
import { Modal } from '../shared/components/Modal';
import { ROLE_LABELS } from '../shared/constants/domain';
import { hasPermission } from '../shared/constants/permissions';
import { NotificationBell } from './NotificationBell';

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);

  const resetPasswordModalState = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError(null);
    setPasswordSuccess(null);
  };

  const openPasswordModal = () => {
    resetPasswordModalState();
    setPasswordModalOpen(true);
  };

  const closePasswordModal = () => {
    resetPasswordModalState();
    setPasswordModalOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);
    if (newPassword.length < 8) {
      setPasswordError('รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }
    setPasswordSaving(true);
    try {
      const res = await apiFetch<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPasswordSuccess(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'ไม่สามารถเปลี่ยนรหัสผ่านได้',
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  const navItems = [
    { to: '/dashboard', label: 'แดชบอร์ดภาพรวม', icon: LayoutDashboard },
    { to: '/cases', label: 'ทะเบียนสำนวนพินัย', icon: FileText },
    { to: '/prosecution', label: 'คิวส่งอัยการ (ม.23)', icon: Gavel },
  ];

  if (hasPermission(user?.role, 'REPORT_VIEW')) {
    navItems.push({ to: '/reports', label: 'รายงานสถิติ', icon: BarChart3 });
  }

  if (hasPermission(user?.role, 'USER_VIEW')) {
    navItems.push({ to: '/settings/users', label: 'เจ้าหน้าที่และสิทธิ์', icon: Users });
  }

  if (hasPermission(user?.role, 'MASTER_DATA_MANAGE')) {
    navItems.push({
      to: '/settings/master-data',
      label: 'ข้อมูลหลัก (สถานี/ฐานความผิด)',
      icon: Database,
    });
  }

  if (hasPermission(user?.role, 'AUDIT_VIEW')) {
    navItems.push({
      to: '/settings/audit-logs',
      label: 'Global Audit Log',
      icon: History,
    });
  }

  return (
    <div className="flex min-h-screen overflow-x-clip bg-slate-50">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-68 flex-col bg-police-900 text-white transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold-500/20 ring-1 ring-gold-500/50">
              <Shield className="h-6 w-6 text-gold-400" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wide text-white">
                PINAI FINE POLICE
              </div>
              <div className="text-[11px] text-slate-300">
                ระบบสำนวนพินัยจราจร ศจร.ตร.
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-slate-300 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-4">
          {hasPermission(user?.role, 'CASE_CREATE') && (
            <Link
              to="/cases/new"
              onClick={() => setMobileOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-semibold text-police-950 shadow-sm transition hover:bg-gold-400"
            >
              <PlusCircle className="h-4 w-4" />
              สร้างสำนวนพินัยใหม่
            </Link>
          )}
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-white/15 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-lg bg-police-950/60 p-3 text-xs">
            <div className="font-semibold text-white">
              {user?.rank} {user?.fullName}
            </div>
            <div className="mt-0.5 text-slate-300">{user?.stationName}</div>
            <div className="mt-1 inline-block rounded bg-gold-500/20 px-2 py-0.5 text-[11px] font-medium text-gold-400">
              {user ? ROLE_LABELS[user.role] : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={openPasswordModal}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
          >
            <KeyRound className="h-4 w-4" />
            เปลี่ยนรหัสผ่าน
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="shrink-0 rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="เปิดเมนู"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-police-900">
                {user?.stationName} ({user?.province})
              </div>
              <div className="truncate text-xs text-slate-500">
                พ.ร.บ. ว่าด้วยการปรับเป็นพินัย พ.ศ. 2565
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <NotificationBell />
            <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 sm:inline-block">
              รหัสเจ้าหน้าที่: {user?.officerCode}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>

      <Modal
        open={passwordModalOpen}
        onClose={closePasswordModal}
        title="เปลี่ยนรหัสผ่านผู้ใช้งาน"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          {passwordError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {passwordError}
            </div>
          )}
          {passwordSuccess && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {passwordSuccess}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700">
              รหัสผ่านปัจจุบัน *
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร) *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              ยืนยันรหัสผ่านใหม่ *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closePasswordModal}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              ปิด
            </button>
            <button
              type="submit"
              disabled={passwordSaving}
              className="rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white hover:bg-police-800 disabled:opacity-60"
            >
              {passwordSaving ? 'กำลังบันทึก...' : 'บันทึกรหัสผ่านใหม่'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
