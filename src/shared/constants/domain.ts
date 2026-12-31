import {
  ApprovalStepStatus,
  CaseStatus,
  DocumentType,
  TicketType,
  UserRole,
} from '../types/domain';

export const CASE_STATUS_META: Record<
  CaseStatus,
  { label: string; shortLabel: string; badgeClass: string; dotClass: string }
> = {
  DRAFT: {
    label: 'ร่างสำนวน (รอออก พหน.1)',
    shortLabel: 'ร่างสำนวน',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500',
  },
  NOTICE_ISSUED: {
    label: 'ออกหนังสือแจ้งข้อกล่าวหา (พหน.1)',
    shortLabel: 'แจ้งข้อกล่าวหา',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  EXPLANATION_RECEIVED: {
    label: 'รับคำชี้แจงแล้ว (รอพิจารณา)',
    shortLabel: 'รับคำชี้แจง',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    dotClass: 'bg-violet-500',
  },
  RETURNED_FOR_REVISION: {
    label: 'ส่งกลับเพื่อแก้ไข (รอเจ้าหน้าที่ปรับปรุง)',
    shortLabel: 'ส่งกลับแก้ไข',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-300',
    dotClass: 'bg-rose-600',
  },
  ORDER_ISSUED: {
    label: 'ออกคำสั่งปรับเป็นพินัย (พหน.2-1)',
    shortLabel: 'ออก พหน.2-1',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  INSTALLMENT_ACTIVE: {
    label: 'อยู่ระหว่างผ่อนชำระค่าปรับ',
    shortLabel: 'ผ่อนชำระ',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    dotClass: 'bg-orange-500',
  },
  PENDING_PROSECUTION_APPROVAL: {
    label: 'รออนุมัติส่งสำนวนอัยการ (ตามลำดับขั้น)',
    shortLabel: 'รออนุมัติส่งอัยการ',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  PAID_CLOSED: {
    label: 'ชำระค่าปรับครบถ้วน (ยุติคดี)',
    shortLabel: 'ชำระครบแล้ว',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  DISMISSED: {
    label: 'สั่งยุติเรื่อง (ไม่สั่งปรับ)',
    shortLabel: 'ยุติเรื่อง',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    dotClass: 'bg-teal-500',
  },
  CANCELLED: {
    label: 'ยกเลิกสำนวนร่าง (เก็บประวัติ Audit)',
    shortLabel: 'ยกเลิกแล้ว',
    badgeClass: 'bg-slate-100 text-slate-500 border-slate-300',
    dotClass: 'bg-slate-400',
  },
  REFERRED_PROSECUTOR: {
    label: 'ส่งสำนวนพนักงานอัยการ (ม.23)',
    shortLabel: 'ส่งอัยการ ม.23',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
};

export const ROLE_LABELS: Record<UserRole, string> = {
  OFFICER: 'พนักงานเจ้าหน้าที่',
  SUPERVISOR: 'หัวหน้างานจราจร / สารวัตรจราจร',
  COMMANDER: 'ผู้กำกับการสถานีตำรวจ (ผกก.)',
  FINANCE: 'เจ้าหน้าที่การเงิน / เปรียบเทียบปรับ',
  ADMIN: 'ผู้ดูแลระบบส่วนกลาง',
};

export const APPROVAL_STEP_STATUS_META: Record<
  ApprovalStepStatus,
  { label: string; badgeClass: string }
> = {
  WAITING: {
    label: 'รอลำดับก่อนหน้า',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  PENDING: {
    label: 'รอพิจารณาอนุมัติ',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  APPROVED: {
    label: 'อนุมัติแล้ว',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  REJECTED: {
    label: 'ตีกลับแก้ไข',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  CANCELLED_BY_PAYMENT: {
    label: 'ยุติคำขอ (ชำระครบแล้ว)',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export const TICKET_TYPE_LABELS: Record<TicketType, string> = {
  ON_SITE: 'ใบสั่งซึ่งหน้า (พบตัวผู้ขับขี่)',
  POSTAL_CAMERA: 'ใบสั่งกล้อง/ส่งทางไปรษณีย์',
};

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  PHN_1: 'หนังสือแจ้งข้อกล่าวหา (พหน.1)',
  PHN_2_1: 'คำสั่งปรับเป็นพินัย (พหน.2-1)',
  EXPLANATION_RECEIPT: 'ใบบันทึกรับคำชี้แจง',
  PROSECUTION_SUMMARY: 'บันทึกสรุปสำนวนส่งพนักงานอัยการ (ม.23)',
  PAYMENT_RECEIPT: 'ใบเสร็จรับเงินค่าปรับเป็นพินัย (e-Receipt)',
};

export const OFFENSE_CATALOG = [
  {
    code: 'TR-101',
    title: 'ขับรถเร็วเกินกว่าอัตราที่กฎหมายกำหนด',
    lawSection: 'พ.ร.บ.จราจรทางบก พ.ศ. 2522 มาตรา 67 วรรคหนึ่ง',
    defaultFine: 1000,
  },
  {
    code: 'TR-105',
    title: 'ฝ่าฝืนสัญญาณไฟจราจรสีแดง',
    lawSection: 'พ.ร.บ.จราจรทางบก พ.ศ. 2522 มาตรา 22(2)',
    defaultFine: 2000,
  },
  {
    code: 'TR-204',
    title: 'จอดรถในที่ห้ามจอด (เส้นขาว-แดง)',
    lawSection: 'พ.ร.บ.จราจรทางบก พ.ศ. 2522 มาตรา 57(10)',
    defaultFine: 500,
  },
  {
    code: 'TR-302',
    title: 'ไม่สวมหมวกนิรภัยขณะขับขี่รถจักรยานยนต์',
    lawSection: 'พ.ร.บ.จราจรทางบก พ.ศ. 2522 มาตรา 122 วรรคหนึ่ง',
    defaultFine: 500,
  },
  {
    code: 'TR-401',
    title: 'ไม่แสดงใบอนุญาตขับขี่เมื่อเจ้าพนักงานเรียกตรวจ',
    lawSection: 'พ.ร.บ.รถยนต์ พ.ศ. 2522 มาตรา 42',
    defaultFine: 1000,
  },
];
