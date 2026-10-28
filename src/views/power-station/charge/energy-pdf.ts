import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';

export async function elementToPdfBlob(element: HTMLElement) {
  const canvas = await html2canvas(element, {
    backgroundColor: '#ffffff',
    scale: 2,
    useCORS: true,
  });
  const image = canvas.toDataURL('image/jpeg', 0.95);
  const pdf = new jsPDF({
    format: 'a4',
    orientation: 'portrait',
    unit: 'mm',
  });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;
  const contentHeight = (canvas.height / canvas.width) * contentWidth;
  if (contentHeight <= pageHeight - margin * 2) {
    pdf.addImage(image, 'JPEG', margin, margin, contentWidth, contentHeight);
  } else {
    const pageContentHeight = pageHeight - margin * 2;
    const sourceHeight = (pageContentHeight / contentWidth) * canvas.width;
    let offset = 0;
    while (offset < canvas.height) {
      const sliceHeight = Math.min(sourceHeight, canvas.height - offset);
      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = sliceHeight;
      const context = slice.getContext('2d');
      context?.drawImage(
        canvas,
        0,
        offset,
        canvas.width,
        sliceHeight,
        0,
        0,
        canvas.width,
        sliceHeight,
      );
      const sliceImage = slice.toDataURL('image/jpeg', 0.95);
      if (offset > 0) {
        pdf.addPage();
      }
      pdf.addImage(
        sliceImage,
        'JPEG',
        margin,
        margin,
        contentWidth,
        (sliceHeight / canvas.width) * contentWidth,
      );
      offset += sliceHeight;
    }
  }
  return pdf.output('blob');
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export async function downloadElementAsPdf(
  element: HTMLElement,
  filename: string,
) {
  const blob = await elementToPdfBlob(element);
  downloadBlob(blob, filename);
}

export async function downloadPdfBlobsAsZip(
  items: Array<{ blob: Blob; filename: string }>,
  zipFilename: string,
) {
  const zip = new JSZip();
  for (const item of items) {
    zip.file(item.filename, item.blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(zipBlob, zipFilename);
}

export function safeFilename(value: string) {
  return String(value).replaceAll(/[\\/:*?"<>|]/g, '-');
}
