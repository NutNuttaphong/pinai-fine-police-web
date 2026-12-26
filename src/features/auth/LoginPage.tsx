import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, KeyRound, Shield, Smartphone, UserCheck } from 'lucide-react';
import { useAuth } from './AuthContext';

const SHOW_DEMO_ACCOUNTS = import.meta.env.DEV;

const DEMO_ACCOUNTS = SHOW_DEMO_ACCOUNTS
  ? [
      { code: 'POL-1001', label: 'พนักงานเจ้าหน้าที่ (ร.ต.อ. สมชาย)', role: 'OFFICER' },
      { code: 'POL-2001', label: 'หัวหน้างานจราจร (พ.ต.ท. วิชัย)', role: 'SUPERVISOR' },
      { code: 'POL-4001', label: 'ผู้กำกับการสถานี (พ.ต.อ. อนุชา)', role: 'COMMANDER' },
      { code: 'POL-3001', label: 'เจ้าหน้าที่การเงิน (ร.ต.ท.หญิง สุนิสา)', role: 'FINANCE' },
      { code: 'ADMIN-0001', label: 'ผู้ดูแลระบบกลาง ศจร.ตร.', role: 'ADMIN' },
    ]
  : [];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [officerCode, setOfficerCode] = useState(
    SHOW_DEMO_ACCOUNTS ? 'POL-2001' : '',
  );
  const [password, setPassword] = useState(
    SHOW_DEMO_ACCOUNTS ? 'Police@2569' : '',
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(officerCode, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'ไม่สามารถเข้าสู่ระบบได้',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-police-950 via-police-900 to-police-800 px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center text-white">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gold-500/20 ring-2 ring-gold-500/50">
            <Shield className="h-9 w-9 text-gold-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-wide">
            PINAI FINE POLICE
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            ระบบบริหารจัดการสำนวนพินัยจราจร สำนักงานตำรวจแห่งชาติ
          </p>
          <p className="mt-0.5 text-xs text-gold-400">
            พ.ร.บ. ว่าด้วยการปรับเป็นพินัย พ.ศ. 2565
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white p-6 shadow-2xl sm:p-8">
          <h2 className="text-lg font-semibold text-police-900">
            เข้าสู่ระบบสำหรับเจ้าหน้าที่
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            กรุณายืนยันตัวตนด้วยรหัสเจ้าหน้าที่ตำรวจหรือบัญชีกลางของ ศจร.ตร.
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="officerCode"
                className="block text-xs font-medium text-slate-700"
              >
                รหัสเจ้าหน้าที่ (Officer Code)
              </label>
              <input
                id="officerCode"
                type="text"
                required
                value={officerCode}
                onChange={(e) => setOfficerCode(e.target.value)}
                placeholder="เช่น POL-2001"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-police-700 focus:ring-2 focus:ring-police-700/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-medium text-slate-700"
              >
                รหัสผ่าน
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-police-700 focus:ring-2 focus:ring-police-700/20 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-police-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-police-800 disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              {submitting ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบ'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>หรือยืนยันตัวตนผ่านระบบภาครัฐ</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            disabled
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500"
            title="เตรียมเชื่อมต่อ OIDC/ThaiD ในเฟส Production"
          >
            <Smartphone className="h-4 w-4" />
            เข้าสู่ระบบด้วย ThaID (เตรียมเปิดใช้งานใน Production)
          </button>

          <Link
            to="/citizen"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-police-700/30 bg-sky-50 px-4 py-2.5 text-xs font-semibold text-police-900 transition hover:bg-sky-100"
          >
            <UserCheck className="h-4 w-4" />
            สำหรับประชาชน: ตรวจสอบใบสั่งพินัย / ยื่นคำชี้แจงออนไลน์
          </Link>

          {SHOW_DEMO_ACCOUNTS && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-semibold text-slate-700">
                บัญชีทดสอบตามบทบาท (โหมดพัฒนาเท่านั้น)
              </div>
              <div className="mt-2 grid grid-cols-1 gap-1.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.code}
                    type="button"
                    onClick={() => {
                      setOfficerCode(acc.code);
                      setPassword('Police@2569');
                    }}
                    className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs transition hover:border-police-700 hover:bg-sky-50/40"
                  >
                    <span className="font-medium text-slate-800">{acc.label}</span>
                    <span className="font-mono text-[11px] text-police-700">
                      {acc.code}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
