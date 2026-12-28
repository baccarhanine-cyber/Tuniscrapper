import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";

//sert a telecharger ficher généré
function downloadBlob(blob, fileName) {
  //1. transformle le fichier en URL temporaire
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  //simule clic pour télécharger
  link.download = fileName;
  link.click();
  //libérer la mémoire
  URL.revokeObjectURL(url);
}

//exporter page html en pdf
export async function exportElementToPdf(element, fileName = "dashboard.pdf") {
  if (!element) return;

  //etape 1 capture ecran html
  const canvas = await html2canvas(element, {
    scale: 2, //qualité
    useCORS: true, //image externe
    backgroundColor: "#ffffff",
  });

  //etape 2 convertion image
  const imgData = canvas.toDataURL("image/png");
  //etape 3 creation pdf
  const pdf = new jsPDF("p", "mm", "a4");
  //etape 4 dimesnion page
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgWidth = pageWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  //etape 5 gestion multi page
  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
  heightLeft -= pageHeight;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
  }

  //etape 6 telechargement pdf
  pdf.save(fileName);
}

//export excel
export function exportSheetsToExcel(
  sheets,
  fileName = "dashboard-export.xlsx",
) {
  //1.creation workbook
  const workbook = XLSX.utils.book_new();

  //2. creation sheet
  sheets.forEach(({ name, data }) => {
    //securisation donnes
    const safeData = Array.isArray(data) && data.length > 0 ? data : [{}];
    // transforme objet js en tableau excel
    const worksheet = XLSX.utils.json_to_sheet(safeData);
    //ajout sheet
    XLSX.utils.book_append_sheet(workbook, worksheet, name);
  });

  //generation fichier
  const excelBuffer = XLSX.write(workbook, {
    bookType: "xlsx",
    type: "array",
  });

  //telechargement
  downloadBlob(
    new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8",
    }),
    fileName,
  );
}
