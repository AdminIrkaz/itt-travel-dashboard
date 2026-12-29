import sharp from "sharp";
import {managerPdf} from "./manager-pdf";

export async function attachment(form:FormData){
  // Only accept bounded raster pages from the manager. Never forward a supplied PDF.
  const pages=form.getAll("page");
  if(!pages.length||pages.length>10)return null;
  const images:Uint8Array[]=[];
  try{
    for(const page of pages){
      if(!(page instanceof File)||page.type!=="image/png")return null;
      const image=sharp(Buffer.from(await page.arrayBuffer()),{limitInputPixels:2480*3508});
      const meta=await image.metadata();
      if(meta.format!=="png"||meta.width!==2480||meta.height!==3508||(meta.pages??1)!==1)return null;
      images.push(await image.png().toBuffer());
    }
  }catch{return null}
  return Buffer.from(await managerPdf(images)).toString("base64");
}
