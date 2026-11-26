export const ID_PHOTO_WIDTH = 70;
export const ID_QR_SIZE = ID_PHOTO_WIDTH * 0.7 * 1.2;

export function studentQrUrl(origin: string, regNo: string) {
  return new URL(`/qr/${encodeURIComponent(regNo.trim().toUpperCase())}`, origin).href;
}

export type StudentQrDetails = {
  reg_no: string; status: "active" | "suspended" | "graduated";
  first_name: string; middle_name: string; other_name: string | null;
  phone: string | null; address: string; email: string | null;
  guardian_name: string | null; guardian_phone: string | null; guardian_address: string | null;
  department: "extra" | "islamiyya" | "tahfiz"; class_name: string | null; enrolled_at: string;
};