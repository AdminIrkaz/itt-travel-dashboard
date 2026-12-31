import type {ManagerReport} from "./manager-pdf";

const escapeHtml=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");

const table='role="presentation" width="100%" cellpadding="0" cellspacing="0"';
const formatter=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});

export function reportEmail(report:ManagerReport,origin:string){
  const esc=escapeHtml;
  const period=report.period.replace(/\d{4}-\d{2}-\d{2}/g,date=>formatter.format(new Date(date+"T00:00:00Z"))).replace(" to "," – ");
  const leads=report.stats[0][1],registrations=report.stats[1][1].replace(/ pax$/i," Pax");
  const text=[report.title,period,"Total Leads Ads · "+leads,[report.stats[1][0],registrations,report.departures].filter(Boolean).join(" · ")];
  const notice=[report.caption.startsWith("Partial")?report.caption:"",!report.lines.length?"No itemised sales for these dates.":""].filter(Boolean).join(" ");
  if(notice)text.push(notice);
  const cards:string[][]=[];
  for(const line of report.lines){
    const detail=line.heading?"":line.detail;
    text.push([line.label,detail,line.value].filter(Boolean).join(" · "));
    if(line.heading||!cards.length)cards.push([]);
    const style=line.heading?"background:#fafaf3;font-size:17px":"border-top:1px solid #d8e5de;font-size:15px";
    const tick=line.heading?'<td width="32" style="background:#fafaf3;padding-left:14px"><div style="background:#108450;color:white;text-align:center;border-radius:9px;line-height:32px;width:32px;font-weight:bold">✓</div></td>':"";
    cards[cards.length-1].push(`<tr>${tick}<td colspan="${line.heading?1:2}" style="${style};padding:14px;overflow-wrap:anywhere"><strong>${esc(line.label)}</strong>${detail?`<br><span style="font:13px/20px Arial;color:#526b63">${esc(detail)}</span>`:""}</td>
      <td align="right" style="${style};padding:14px;color:#00714f;white-space:nowrap"><strong>${esc(line.value)}</strong></td></tr>`);
  }
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>@media(max-width:550px){.pad{padding:16px!important}.total{font-size:17px!important}.number{font-size:20px!important}.logo{width:54px!important}.title{font-size:22px!important}}</style></head>
  <body style="margin:0;background:#f3f7f5;padding:10px;font:15px Arial,sans-serif;color:#103d34">
  <table ${table} align="center" style="max-width:790px;background:white;border:1px solid #d8e5de;border-top:4px solid #c9982c;border-radius:16px"><tr><td class="pad" style="padding:42px">
  <table ${table} style="border-bottom:1px solid #d8e5de;margin-bottom:20px"><tr>
  <td width="1%" style="padding:0 14px 18px 0"><img class="logo" src="${esc(origin)}/irkaz-logo.png" width="74" alt="Irkaz" style="display:block"></td>
  <td style="padding-bottom:18px;color:#526b63;font-size:14px"><h1 class="title" style="font:700 29px Arial;color:#004b39;margin:0 0 6px">${esc(report.title)}</h1>${esc(period)}</td></tr></table>
  <table ${table} style="background:#edf5f0;border-radius:14px;color:#063d30"><tr>
  <td class="total" style="padding:16px 0 16px 6%;font:bold 21px Arial">Total Leads Ads</td>
  <td class="number" align="right" style="padding:16px 6% 16px 0;font:bold 29px Arial">${esc(leads)}</td></tr></table>
  <table ${table} style="table-layout:fixed;margin:12px 0 22px;background-color:#005337;background-image:linear-gradient(115deg,#005337 56%,#946705 56%,#b08218);border-radius:14px;color:white"><tr>
  <td class="total" width="52%" style="padding:16px 0 16px 6%;font:bold 21px Arial">${esc(report.stats[1][0])}<br><span style="font:13px Arial;color:#e2f4e8">${esc(report.departures??"")}</span></td>
  <td class="number" align="right" style="padding:16px 6% 16px 0;font:bold 29px Arial">${esc(registrations)}</td></tr></table>
  ${notice?`<p>${esc(notice)}</p>`:""}
  ${cards.map(rows=>`<table ${table} style="margin-top:16px;border:1px solid #dec792;border-radius:14px;overflow:hidden;color:#103d34">${rows.join("")}</table>`).join("")}
  </td></tr></table></body></html>`;
  return {html,text:[...text,report.foot].join("\n")};
}
