import { toThaiDigits } from '../../shared/utils/format';

export interface DocumentPayloadSnapshot {
  offenseCode?: string;
  offenseTitle?: string;
  offenseLawSection?: string;
  licensePlate?: string;
  vehicleType?: string;
  location?: string;
  incidentAt?: string;
  fineAmount?: number;
  explanationDueAt?: string | null;
  paymentDueAt?: string | null;
  prosecutorRefNo?: string | null;
  prosecutorNotes?: string | null;
  referredAt?: string | null;
  note?: string | null;
  isDraftPreview?: boolean;
}

export function parseDocumentPayload(
  payloadJson: string | null | undefined,
): DocumentPayloadSnapshot {
  if (!payloadJson) return {};
  try {
    const parsed = JSON.parse(payloadJson) as unknown;
    return parsed && typeof parsed === 'object'
      ? (parsed as DocumentPayloadSnapshot)
      : {};
  } catch {
    return {};
  }
}

export interface OfficialThaiDateParts {
  day: string;
  month: string;
  year: string;
  full: string;
}

export function formatOfficialThaiDateParts(
  iso: string | null | undefined,
): OfficialThaiDateParts {
  if (!iso) {
    return { day: '....', month: '................', year: '........', full: '-' };
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { day: '....', month: '................', year: '........', full: '-' };
  }
  const day = toThaiDigits(d.getDate());
  const month = d.toLocaleDateString('th-TH', { month: 'long' });
  const year = toThaiDigits(d.getFullYear() + 543);
  return {
    day,
    month,
    year,
    full: `${day} ${month} พ.ศ. ${year}`,
  };
}

export function formatOfficialThaiDate(iso: string | null | undefined): string {
  return formatOfficialThaiDateParts(iso).full;
}

export function formatOfficialThaiTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return toThaiDigits(`${hh}:${mm} น.`);
}

export function formatOfficialProvince(province: string): string {
  const trimmed = province.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('จังหวัด') ||
    trimmed.includes('กรุงเทพ') ||
    trimmed.startsWith('กทม')
  ) {
    return trimmed === 'กทม.' || trimmed === 'กทม'
      ? 'กรุงเทพมหานคร'
      : trimmed;
  }
  return `จังหวัด${trimmed}`;
}

export function formatBareProvince(province: string): string {
  const trimmed = province.trim();
  if (!trimmed) return '-';
  if (trimmed === 'กทม.' || trimmed === 'กทม') return 'กรุงเทพมหานคร';
  return trimmed.replace(/^จังหวัด/, '');
}

export function getProvincialProsecutorLabel(province: string): string {
  const bare = formatBareProvince(province);
  if (bare.includes('กรุงเทพ')) {
    return 'พนักงานอัยการผู้มีอำนาจดำเนินคดี (สำนักงานอัยการพิเศษฝ่ายคดีศาลแขวงกรุงเทพมหานคร)';
  }
  return `อัยการจังหวัด${bare} (พนักงานอัยการผู้มีอำนาจดำเนินคดี)`;
}

const FULL_RANK_MAP: Record<string, string> = {
  'พล.ต.อ.': 'พลตำรวจเอก',
  'พล.ต.ท.': 'พลตำรวจโท',
  'พล.ต.ต.': 'พลตำรวจตรี',
  'พ.ต.อ.': 'พันตำรวจเอก',
  'พ.ต.ท.': 'พันตำรวจโท',
  'พ.ต.ต.': 'พันตำรวจตรี',
  'ร.ต.อ.': 'ร้อยตำรวจเอก',
  'ร.ต.ท.': 'ร้อยตำรวจโท',
  'ร.ต.ต.': 'ร้อยตำรวจตรี',
  'ร.ต.อ.หญิง': 'ร้อยตำรวจเอกหญิง',
  'ร.ต.ท.หญิง': 'ร้อยตำรวจโทหญิง',
  'ร.ต.ต.หญิง': 'ร้อยตำรวจตรีหญิง',
  'ด.ต.': 'ดาบตำรวจ',
  'จ.ส.ต.': 'จ่าสิบตำรวจ',
  'ส.ต.อ.': 'สิบตำรวจเอก',
  'ส.ต.ท.': 'สิบตำรวจโท',
  'ส.ต.ต.': 'สิบตำรวจตรี',
};

export function expandPoliceRank(rank: string | null | undefined): string {
  if (!rank) return '';
  const trimmed = rank.trim();
  return FULL_RANK_MAP[trimmed] || trimmed;
}

export function formatOfficialFineNumber(amount: number): string {
  return toThaiDigits(
    amount.toLocaleString('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  );
}
