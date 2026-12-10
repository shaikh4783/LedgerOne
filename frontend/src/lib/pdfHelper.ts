import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export async function generatePdfBlob(elementId: string): Promise<{ blob: Blob; fileName: string } | null> {
  const element = document.getElementById(elementId);
  if (!element) return null;

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff'
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const imgWidth = 210; // A4 width in mm
  const pageHeight = 297; // A4 height in mm
  const imgHeight = (canvas.height * imgWidth) / canvas.width;
  
  pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, Math.min(imgHeight, pageHeight));
  const pdfBlob = pdf.output('blob');
  return { blob: pdfBlob, fileName: 'Document.pdf' };
}

export async function sharePdfToWhatsApp(
  elementId: string, 
  fileName: string, 
  captionText: string
): Promise<void> {
  try {
    const res = await generatePdfBlob(elementId);
    if (!res) {
      alert('Could not find document container to create PDF');
      return;
    }

    const file = new File([res.blob], fileName, { type: 'application/pdf' });

    // Check if Web Share API with files is supported (supported on Chrome Android, Safari iOS, Edge Mobile)
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: fileName,
        text: captionText,
        files: [file]
      });
      return;
    }

    // On Desktop or browsers where direct file sharing is restricted by browser security policies:
    // 1. Auto-download the PDF directly to device
    const downloadUrl = URL.createObjectURL(res.blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);

    // 2. Open WhatsApp Web / App with message informing the user the PDF is downloaded and ready to attach
    const fullCaption = `${captionText}\n\n📎 *Note: The official PDF (${fileName}) has been downloaded to your device. Please attach it here in WhatsApp.*`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(fullCaption)}`, '_blank');
  } catch (error) {
    console.error('PDF sharing error:', error);
    // Fallback to text link
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(captionText)}`, '_blank');
  }
}
