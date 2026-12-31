import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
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
  Search,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { apiFetch } from '../shared/api/http';
import { Modal } from '../shared/components/Modal';
import { RtpEmblem } from '../shared/components/RtpEmblem';
import { useToast } from '../shared/components/ToastContext';
import { ROLE_LABELS } from '../shared/constants/domain';
import { hasPermission } from '../shared/constants/permissions';
import { NotificationBell } from './NotificationBell';

export function AppLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const quickSearchRef = useRef<HTMLInputElement | null>(null);
  const mainContentRef = useRef<HTMLElement | null>(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);

  useEffect(() => {
    mainContentRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        quickSearchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    const term = quickSearch.trim();
    if (!term) return;
    navigate(`/cases?search=${encodeURIComponent(term)}`);
    setQuickSearch('');
    quickSearchRef.current?.blur();
  };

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
      closePasswordModal();
      showToast({
        type: 'success',
        title: 'เปลี่ยนรหัสผ่านสำเร็จ — กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
        description: res.message,
        durationMs: 5000,
      });
      logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'ไม่สามารถเปลี่ยนรหัสผ่านได้',
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  const canAccessProsecution =
    hasPermission(user?.role, 'PROSECUTION_REQUEST') ||
    hasPermission(user?.role, 'PROSECUTION_APPROVE_STEP_2') ||
    hasPermission(user?.role, 'PROSECUTION_APPROVE_STEP_3') ||
    hasPermission(user?.role, 'PROSECUTION_REFER');

  const navItems = [
    { to: '/dashboard', label: 'แดชบอร์ดภาพรวม', icon: LayoutDashboard },
    { to: '/cases', label: 'ทะเบียนสำนวนพินัย', icon: FileText },
  ];

  if (canAccessProsecution) {
    navItems.push({ to: '/prosecution', label: 'คิวส่งอัยการ (ม.23)', icon: Gavel });
  }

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
      label:
        user?.role === 'ADMIN'
          ? 'Global Audit Log'
          : 'บันทึกตรวจสอบสถานี',
      icon: History,
    });
  }

  return (
    <div className="fixed inset-0 flex overflow-hidden bg-[#f1f5f9] print:static print:block print:h-auto print:overflow-visible">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-police-950/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar (RTP Deep Navy Theme — locked to viewport height, never stretches with content) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex h-full max-h-full w-68 shrink-0 flex-col overflow-hidden bg-gradient-to-b from-police-950 via-police-900 to-police-950 text-white transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="rtp-tricolor-bar h-1 w-full shrink-0" />
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/95 p-1 shadow-xs">
              <RtpEmblem className="h-8 w-8" variant="silver" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wide text-white">
                Pinai Fine Police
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

        <div className="shrink-0 px-4 py-4">
          {hasPermission(user?.role, 'CASE_CREATE') && (
            <Link
              to="/cases/new"
              onClick={() => setMobileOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-crimson-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-crimson-700"
            >
              <PlusCircle className="h-4 w-4" />
              สร้างสำนวนพินัยใหม่
            </Link>
          )}
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-[5px] px-3 py-2.5 text-sm font-normal transition ${
                    isActive
                      ? 'border-l-4 border-crimson-600 bg-white/15 font-medium text-white shadow-xs'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="rounded-[5px] bg-black/20 p-3 text-xs ring-1 ring-white/10">
            <div className="font-medium text-white">
              {user?.rank} {user?.fullName}
            </div>
            <div className="mt-0.5 text-slate-300">{user?.stationName}</div>
            <div className="mt-1.5 inline-block rounded bg-crimson-600/25 px-2 py-0.5 text-[11px] font-medium text-rose-100 ring-1 ring-crimson-600/40">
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
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden print:overflow-visible">
        <div className="no-print rtp-tricolor-bar h-1 w-full shrink-0" />
        <header className="no-print relative z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 shadow-2xs lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="shrink-0 rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="เปิดเมนู"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden h-8 w-1.5 shrink-0 rounded-[2px] bg-police-900 sm:block" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-police-950">
                {user?.role === 'ADMIN'
                  ? 'ส่วนกลาง ศจร.ตร. (กำกับดูแลทุกสถานี)'
                  : `${user?.stationName} (${user?.province})`}
              </div>
              <div className="truncate text-xs text-slate-500">
                ศูนย์บริหารงานจราจร สำนักงานตำรวจแห่งชาติ • พ.ร.บ. ปรับเป็นพินัย พ.ศ. 2565
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <form
              onSubmit={handleQuickSearch}
              className="relative hidden md:block"
            >
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={quickSearchRef}
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="ค้นหาด่วน: เลขสำนวน / ทะเบียน... (Ctrl+K)"
                aria-label="ค้นหาสำนวนด่วน"
                className="w-56 rounded-[5px] border border-slate-300 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 transition focus:w-68 focus:border-police-900 focus:bg-white focus:outline-none lg:w-64"
              />
            </form>
            <NotificationBell />
            <span className="hidden rounded-[5px] border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-police-950 sm:inline-block">
              รหัสเจ้าหน้าที่: {user?.officerCode}
            </span>
          </div>
        </header>

        <main
          ref={mainContentRef}
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 lg:p-8 print:overflow-visible"
        >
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
