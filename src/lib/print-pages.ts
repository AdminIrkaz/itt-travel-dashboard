// Canvas units are half the output resolution. Reserve the last 120 for the footer.
export type PrintLine = {label:string; detail:string; value:string; note?:string; group?:string; heading?:boolean; position?:{overall:number; monthly:number; balance:number}};
export function paginate(lines:PrintLine[], top:number) {
  const pages:PrintLine[][]=[[]];
  let y=top;
  for(const line of lines){
    let page=pages[pages.length-1];
    if(y+82+(line.heading?82:0)>1634){
      const last=page[page.length-1];
      page=[];
      pages.push(page);
      y=top;
      if(!line.heading && last.group){
        const header=pages[pages.length-2].find(item=>item.heading && item.group===last.group);
        if(header){page.push({...header,value:"Continued"});y+=82;}
      }
    }
    page.push(line);
    y+=82;
  }
  return pages;
}

// A4 at 300 dpi. Replace the browser's default 96 dpi pHYs chunk, including its CRC.
export function printDensity(bytes:Uint8Array){
  const density=new Uint8Array([0,0,0,9,112,72,89,115,0,0,46,35,0,0,46,35,1,120,165,63,118]);
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let i=33;
  while(i+12<=bytes.length){
    const type=view.getUint32(i+4);
    if(type===0x70485973 || type===0x49444154){
      const skip=type===0x70485973?view.getUint32(i)+12:0;
      const result=new Uint8Array(bytes.length+21-skip);
      result.set(bytes.subarray(0,i));
      result.set(density,i);
      result.set(bytes.subarray(i+skip),i+21);
      return result;
    }
    i+=view.getUint32(i)+12;
  }
  throw new Error("Invalid PNG");
}

export function dashboardLayout(lines:PrintLine[]){
  const top=632;
  const rowHeight=82;
  const height=top+Math.max(1,lines.length)*rowHeight+142;
  // Keep a continuous dashboard within common mobile canvas limits.
  const scale=Math.min(2,8192/height,Math.sqrt(15_000_000/(1240*height)));
  return {height,scale,rowHeight,pages:[lines]};
}
