import { UserRole } from '../types/domain';

export type Permission =
  | 'CASE_VIEW'
  | 'CASE_CREATE'
  | 'CASE_EDIT'
  | 'CASE_RETURN_REVISION'
  | 'EVIDENCE_MANAGE'
  | 'NOTICE_ISSUE'
  | 'EXPLANATION_RECORD'
  | 'ORDER_ISSUE'
  | 'CASE_DISMISS'
  | 'INSTALLMENT_APPROVE'
  | 'PAYMENT_RECORD'
  | 'PII_REVEAL'
  | 'PROSECUTION_REQUEST'
  | 'PROSECUTION_APPROVE_STEP_2'
  | 'PROSECUTION_APPROVE_STEP_3'
  | 'PROSECUTION_REFER'
  | 'USER_VIEW'
  | 'USER_MANAGE'
  | 'MASTER_DATA_MANAGE'
  | 'AUDIT_VIEW'
  | 'REPORT_VIEW';

export const ALL_PERMISSIONS: Permission[] = [
  'CASE_VIEW',
  'CASE_CREATE',
  'CASE_EDIT',
  'CASE_RETURN_REVISION',
  'EVIDENCE_MANAGE',
  'NOTICE_ISSUE',
  'EXPLANATION_RECORD',
  'ORDER_ISSUE',
  'CASE_DISMISS',
  'INSTALLMENT_APPROVE',
  'PAYMENT_RECORD',
  'PII_REVEAL',
  'PROSECUTION_REQUEST',
  'PROSECUTION_APPROVE_STEP_2',
  'PROSECUTION_APPROVE_STEP_3',
  'PROSECUTION_REFER',
  'USER_VIEW',
  'USER_MANAGE',
  'MASTER_DATA_MANAGE',
  'AUDIT_VIEW',
  'REPORT_VIEW',
];

export const PERMISSION_LABELS: Record<Permission, string> = {
  CASE_VIEW: 'ดูแดชบอร์ดและรายละเอียดสำนวน',
  CASE_CREATE: 'สร้างสำนวนพินัยจราจรใหม่',
  CASE_EDIT: 'แก้ไขข้อมูลสำนวนและส่งพิจารณาใหม่',
  CASE_RETURN_REVISION: 'ส่งกลับสำนวนให้พนักงานเจ้าหน้าที่แก้ไข',
  EVIDENCE_MANAGE: 'อัปโหลดและลบรูปภาพประกอบความผิด',
  NOTICE_ISSUE: 'ออกหนังสือแจ้งข้อกล่าวหา (พหน.1)',
  EXPLANATION_RECORD: 'บันทึกคำชี้แจงของผู้ถูกกล่าวหา',
  ORDER_ISSUE: 'อนุมัติและออกคำสั่งปรับเป็นพินัย (พหน.2-1)',
  CASE_DISMISS: 'สั่งยุติเรื่อง (ไม่สั่งปรับ)',
  INSTALLMENT_APPROVE: 'อนุมัติ/ไม่อนุมัติแผนผ่อนชำระค่าปรับและตารางงวด',
  PAYMENT_RECORD: 'บันทึกการรับชำระและผ่อนชำระค่าปรับ',
  PII_REVEAL: 'เปิดดูเลขประจำตัวประชาชนฉบับเต็ม (บันทึก Audit Log ตาม PDPA)',
  PROSECUTION_REQUEST: 'เสนอขออนุมัติส่งอัยการ (ขั้นที่ 1)',
  PROSECUTION_APPROVE_STEP_2: 'อนุมัติ/ตีกลับส่งอัยการ (ขั้นที่ 2)',
  PROSECUTION_APPROVE_STEP_3: 'ลงนามอนุมัติ/ตีกลับส่งอัยการ (ขั้นที่ 3)',
  PROSECUTION_REFER: 'นำส่งสำนวนพนักงานอัยการ (ม.23)',
  USER_VIEW: 'ดูรายชื่อเจ้าหน้าที่และสิทธิ์การใช้งาน',
  USER_MANAGE: 'เพิ่ม แก้ไข ระงับสิทธิ์ และลบบัญชีเจ้าหน้าที่',
  MASTER_DATA_MANAGE: 'จัดการข้อมูลหลัก (สถานีตำรวจ และฐานความผิด/อัตราค่าปรับ)',
  AUDIT_VIEW: 'ตรวจสอบและส่งออก Global Audit Log ทั้งระบบ',
  REPORT_VIEW: 'ดูและส่งออกรายงานสถิติสำนวนพินัย',
};

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  OFFICER: [
    'CASE_VIEW',
    'CASE_CREATE',
    'CASE_EDIT',
    'EVIDENCE_MANAGE',
    'NOTICE_ISSUE',
    'EXPLANATION_RECORD',
    'PROSECUTION_REQUEST',
    'PII_REVEAL',
  ],
  SUPERVISOR: [
    'CASE_VIEW',
    'CASE_RETURN_REVISION',
    'ORDER_ISSUE',
    'CASE_DISMISS',
    'INSTALLMENT_APPROVE',
    'PROSECUTION_APPROVE_STEP_2',
    'USER_VIEW',
    'REPORT_VIEW',
    'PII_REVEAL',
  ],
  COMMANDER: [
    'CASE_VIEW',
    'CASE_DISMISS',
    'PROSECUTION_APPROVE_STEP_3',
    'PROSECUTION_REFER',
    'USER_VIEW',
    'AUDIT_VIEW',
    'REPORT_VIEW',
    'PII_REVEAL',
  ],
  FINANCE: ['CASE_VIEW', 'PAYMENT_RECORD', 'REPORT_VIEW'],
  ADMIN: [
    'CASE_VIEW',
    'USER_VIEW',
    'USER_MANAGE',
    'MASTER_DATA_MANAGE',
    'AUDIT_VIEW',
    'REPORT_VIEW',
  ],
};

export function hasPermission(
  role: UserRole | undefined,
  permission: Permission,
): boolean {
  if (!role) return false;
  return (ROLE_PERMISSIONS[role] ?? []).includes(permission);
}
