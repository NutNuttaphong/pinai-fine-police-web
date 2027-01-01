import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, KeyRound, UserCheck } from 'lucide-react';
import { useAuth } from './AuthContext';
import { RtpThemeBackdrop } from '../../shared/components/RtpThemeBackdrop';
import { RtpEmblem } from '../../shared/components/RtpEmblem';

const SHOW_DEMO_ACCOUNTS =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_ACCOUNTS === 'true';

const DEMO_ACCOUNTS = SHOW_DEMO_ACCOUNTS
  ? [
      { code: 'POL-1001', label: 'พนักงานเจ้าหน้าที่', role: 'OFFICER' },
      { code: 'POL-2001', label: 'หัวหน้างานจราจร', role: 'SUPERVISOR' },
      { code: 'POL-4001', label: 'ผกก.สถานี', role: 'COMMANDER' },
      { code: 'POL-3001', label: 'การเงิน', role: 'FINANCE' },
      { code: 'ADMIN-0001', label: 'ผู้ดูแลระบบกลาง', role: 'ADMIN' },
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
  const [thaidNotice, setThaidNotice] = useState(false);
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
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-x-clip px-4 py-6 sm:px-8 lg:px-12">
      <RtpThemeBackdrop />

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Left Column: Official Pinai Fine Police White Card */}
        <div className="flex w-full justify-center">
          <div className="rtp-card-shadow w-full max-w-[448px] rounded-[6px] border border-slate-200/80 bg-white px-7 py-6 sm:px-9 sm:py-7">
            {/* Signature Vertical Navy Bar + Stacked Brand Title */}
            <div className="flex items-center gap-3.5">
              <div className="h-[58px] w-[7px] shrink-0 bg-police-900" />
              <div>
                <h1 className="text-[22px] leading-snug font-bold text-black">
                  ระบบสำนวนพินัยจราจร
                </h1>
                <p className="text-[18px] leading-snug font-normal text-black">
                  Pinai Fine Police
                </p>
              </div>
            </div>

            {/* Sign-In Heading */}
            <h2 className="mt-5 text-center text-[22px] font-bold text-black">
              เข้าสู่ระบบ
            </h2>

            {/* Official ThaID Outline Button (matches pinai-fine.police.go.th) */}
            <div className="mt-3.5">
              <button
                type="button"
                onClick={() => setThaidNotice((prev) => !prev)}
                className="flex h-[40px] w-full items-center justify-center gap-2.5 rounded-[5px] border border-[#cfcfcf] bg-white px-4 text-[14.5px] font-normal text-police-950 transition hover:border-police-900 hover:bg-slate-50"
              >
                <img
                  src="/thaid-logo.png"
                  alt="ThaID"
                  className="h-[24px] w-[24px] shrink-0 rounded-[4px] object-contain"
                />
                <span>เข้าสู่ระบบด้วยแอปพลิเคชัน ThaiID</span>
              </button>
              {thaidNotice && (
                <div className="mt-2 rounded-[5px] border border-slate-200 bg-slate-50 px-3 py-1.5 text-center text-[11px] text-slate-600">
                  การยืนยันตัวตนผ่านแอปพลิเคชัน ThaiID (OIDC) เตรียมเปิดใช้งานในระบบ Production — กรุณาเข้าสู่ระบบด้วยบัญชีผู้ใช้งานด้านล่าง
                </div>
              )}
            </div>

            {/* Centered Divider */}
            <div className="my-2.5 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-slate-500">หรือ</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {error && (
              <div className="mb-3 flex items-start gap-2 rounded-[5px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Officer Account Sign-In Form */}
            <form onSubmit={handleSubmit} className="space-y-2.5">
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
                  className="mt-1 h-[38px] w-full rounded-[5px] border border-[#cfcfcf] px-3 text-sm text-police-950 transition focus:border-police-900 focus:ring-2 focus:ring-police-900/15 focus:outline-none"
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
                  className="mt-1 h-[38px] w-full rounded-[5px] border border-[#cfcfcf] px-3 text-sm text-police-950 transition focus:border-police-900 focus:ring-2 focus:ring-police-900/15 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 flex h-[40px] w-full items-center justify-center gap-2 rounded-[5px] bg-police-900 px-4 text-[14.5px] font-medium text-white shadow-xs transition hover:bg-police-950 disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                {submitting
                  ? 'กำลังตรวจสอบสิทธิ์...'
                  : 'เข้าสู่ระบบด้วย บัญชีผู้ใช้งาน'}
              </button>
            </form>

            {/* Citizen Portal Secondary Button */}
            <Link
              to="/citizen"
              className="mt-2.5 flex h-[38px] w-full items-center justify-center gap-2 rounded-[5px] border border-[#cfcfcf] bg-slate-50/70 px-3 text-xs font-medium text-police-950 transition hover:border-crimson-600 hover:bg-rose-50/50 hover:text-crimson-600"
            >
              <UserCheck className="h-4 w-4 shrink-0" />
              สำหรับประชาชน: ตรวจสอบใบสั่งพินัย / ยื่นคำชี้แจงออนไลน์
            </Link>

            {SHOW_DEMO_ACCOUNTS && (
              <div className="mt-3.5 rounded-[5px] border border-slate-200/90 bg-slate-50/80 p-2.5">
                <div className="mb-1.5 text-[11px] font-medium text-slate-500">
                  เลือกบัญชีทดสอบด่วน (โหมดพัฒนาเท่านั้น)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {DEMO_ACCOUNTS.map((acc) => {
                    const selected = officerCode === acc.code;
                    return (
                      <button
                        key={acc.code}
                        type="button"
                        onClick={() => {
                          setOfficerCode(acc.code);
                          setPassword('Police@2569');
                        }}
                        className={`flex items-center justify-between gap-1 rounded-[4px] border px-2 py-1 text-left text-[11px] transition ${
                          selected
                            ? 'border-police-900 bg-police-900/5 text-police-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-police-900'
                        }`}
                      >
                        <span className="truncate font-medium">{acc.label}</span>
                        <span className="shrink-0 font-mono text-[10px] text-police-900">
                          {acc.code}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Official Notice Footer matching pinai-fine.police.go.th */}
            <hr className="my-4 border-slate-200" />
            <div className="space-y-1 text-[#73818f]">
              <div className="text-[13px] font-medium text-[#1e293b]">
                ศูนย์บริหารงานจราจร สำนักงานตำรวจแห่งชาติ
              </div>
              <ul className="list-disc space-y-0.5 pl-4 text-[11.5px] leading-relaxed">
                <li>เดินทางสะดวก ปลอดภัย ต้องร่วมใจรักษาวินัยจราจร</li>
                <li>
                  แนะนำให้เปิดใช้งานด้วยอุปกรณ์ Computer Desktop / Laptop
                  เพื่อการแสดงผลที่สมบูรณ์
                </li>
              </ul>
              <div className="pt-0.5 text-[11px]">Version 1.0.2</div>
            </div>
          </div>
        </div>

        {/* Right Column: Royal Thai Police Silver Emblem & Agency Title (lifted cleanly into the bright silver upper canvas) */}
        <div className="hidden flex-col items-center justify-center lg:-mt-28 lg:flex">
          <RtpEmblem
            className="h-auto w-[310px] drop-shadow-[0_6px_16px_rgba(15,23,42,0.12)] xl:w-[335px]"
            variant="silver"
          />
          <div className="mt-4 text-center">
            <div className="text-[36px] leading-tight font-bold tracking-tight text-[#1e293b] [text-shadow:0_1px_10px_rgba(255,255,255,0.95)]">
              สำนักงานตำรวจแห่งชาติ
            </div>
            <div className="mt-1 text-sm font-medium text-slate-600 [text-shadow:0_1px_8px_rgba(255,255,255,0.95)]">
              พ.ร.บ. ว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
