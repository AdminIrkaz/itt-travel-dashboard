import {PDFDocument,StandardFonts,rgb} from "pdf-lib";
import {paginate} from "./print-pages";
import type {leadsReport} from "./a4";
export type ManagerReport=ReturnType<typeof leadsReport>;
export async function managerPdf(report:ManagerReport){
  const doc=await PDFDocument.create();
  const regular=await doc.embedFont(StandardFonts.Helvetica);
  const bold=await doc.embedFont(StandardFonts.HelveticaBold);
  const green=rgb(0,.32,.24),white=rgb(1,1,1);
  const pages=paginate(report.lines,474);
  for(const [i,lines] of pages.entries()){
    const page=doc.addPage([595,842]);
    function text(value:string,x:number,y:number,size:number,width:number,strong=false,color=green){
      const font=strong?bold:regular;
      const str=value.replace(/[^\x20-\x7e\xa0-\xff–—]/g,"?");
      page.drawText(str,{x,y,font,color,size:Math.min(size,width*size/Math.max(1,font.widthOfTextAtSize(str,size)))});
    }
    page.drawRectangle({x:0,y:730,width:595,height:112,color:green});
    text("IRKAZ TRAVEL & TOURS",32,812,10,400,true,white);
    text(report.title,32,780,24,500,true,white);
    text(report.period,32,752,12,530,false,white);
    report.stats.forEach(([label,val],j)=>{
      const y=688-j*37;
      const color=j===0?green:white;
      page.drawRectangle({x:30,y,width:535,height:33,color:j===0?rgb(.93,.96,.94):green});
      text(label,46,y+11,13,300,true,color);
      text(val,549-bold.widthOfTextAtSize(val,16),y+10,16,180,true,color);
    });
    text(report.caption,32,634,11,520,true);
    lines.forEach((line,j)=>{
      const y=596-j*39;
      page.drawRectangle({x:30,y:y-18,width:535,height:38,color:line.heading?rgb(.88,.94,.9):j%2?white:rgb(.96,.98,.97)});
      text(line.label,39,y+3,11,390,true);
      text(line.detail,39,y-10,9,390);
      text(line.value,450,y,11,108,true);
    });
    text(report.foot,32,32,9,440);text((i+1)+" / "+pages.length,515,32,10,55);
  }
  return doc.save();
}
