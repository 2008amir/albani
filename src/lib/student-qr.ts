const ID_PHOTO_BASE = 70;
// Passport area enlarged 1.35x from the original 70px square.
export const ID_PHOTO_WIDTH = ID_PHOTO_BASE * 1.35;
// QR keeps its own fixed square side: 70% of the original photo width, then 1.2x.
export const ID_QR_SIZE = ID_PHOTO_BASE * 0.7 * 1.2;

export function studentQrUrl(origin: string, regNo: string) {
  return new URL(`/qr/${encodeURIComponent(regNo.trim().toUpperCase())}`, origin).href;
}

export type StudentQrDetails = {
  reg_no: string; status: "active" | "suspended" | "graduated";
  first_name: string; middle_name: string; other_name: string | null;
  phone: string | null; address: string; email: string | null;
  guardian_name: string | null; guardian_phone: string | null; guardian_address: string | null;
  department: "extra" | "islamiyya" | "tahfiz"; class_name: string | null; enrolled_at: string; photo_path?: string | null;
};
/** Passport photos live in the media bucket and are served through the public media route. */
export const studentPhotoUrl = (path: string | null | undefined) => (path ? `/api/public/media/${path}` : null);
