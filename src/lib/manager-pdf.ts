import {PDFDocument,PageSizes} from "pdf-lib";
import type {leadsReport} from "./a4";
export type ManagerReport=ReturnType<typeof leadsReport>;

// Each image already includes the approved card, whitespace and page breaks.
export async function managerPdf(images:Uint8Array[]){
  if(!images.length)throw Error("Missing report pages");
  const doc=await PDFDocument.create();
  doc.setTitle("Irkaz Leads Report");
  for(const bytes of images){
    const image=await doc.embedPng(bytes);
    const page=doc.addPage(PageSizes.A4);
    page.drawImage(image,{x:0,y:0,...page.getSize()});
    await image.embed();
  }
  return doc.save();
}
