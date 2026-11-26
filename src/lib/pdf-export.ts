/** Browser-only: renders DOM nodes to a PDF, one node per page. Imported libraries load on demand. */
export async function exportNodesToPdf(nodes: HTMLElement[], opts: { filename: string; widthMm: number; heightMm: number }) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
  const landscape = opts.widthMm > opts.heightMm;
  const pdf = new jsPDF({ unit: "mm", format: [opts.widthMm, opts.heightMm], orientation: landscape ? "landscape" : "portrait" });
  for (let i = 0; i < nodes.length; i++) {
    const canvas = await html2canvas(nodes[i]!, { scale: 3, useCORS: true, backgroundColor: "#ffffff" });
    if (i > 0) pdf.addPage([opts.widthMm, opts.heightMm], landscape ? "landscape" : "portrait");
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, opts.widthMm, opts.heightMm);
  }
  pdf.save(opts.filename);
}
/** ISO/IEC 7810 ID-1 card size (credit-card size). */
export const ID_CARD_MM = { widthMm: 85.6, heightMm: 53.98 };
export const A4_MM = { widthMm: 210, heightMm: 297 };
