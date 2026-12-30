import type {ManagerReport} from "./manager-pdf";

const escapeHtml=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");

export function reportEmail(report:ManagerReport){
  const esc=escapeHtml;
  const text=[report.title,report.period];
  function row(label:string,value:string,detail:string,bg:string,color:string,accent=bg){
    text.push([label,value,detail].filter(Boolean).join(" · "));
    return `<tr><td style="padding:14px;background:${bg};color:${color};overflow-wrap:anywhere"><strong>${esc(label)}</strong>${detail?`<br><span style="font-size:13px">${esc(detail)}</span>`:""}</td>
      <td align="right" style="padding:14px;background:${accent};color:${color};white-space:nowrap"><strong>${esc(value)}</strong></td></tr>`;
  }
  const rows=[
    row(report.stats[0][0],report.stats[0][1],"","#eff6f2","#103d34"),
    row("Deposit",report.stats[1][1],report.departures??"","#00533f","#ffffff","#946900"),
    ...(report.caption.startsWith("Partial")?[row(report.caption,"","","#fff5dc","#744700")]:[]),
    ...report.lines.map(line=>row(line.label,line.value,line.heading?"":line.detail,line.heading?"#eff6f2":"#ffffff","#00533f")),
    ...(!report.lines.length?[row("No itemised sales for this period.","","","#ffffff","#506963")]:[])
  ];
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;background:#f3f7f5;padding:12px"><table role="presentation" align="center" width="100%" cellspacing="0" style="max-width:640px;background:white;border-top:4px solid #cb982b;font:16px Arial,sans-serif;color:#00533f">
  <tr><td colspan="2" style="padding:22px 14px"><strong>Irkaz Travel &amp; Tours</strong><h1 style="font-size:26px;margin:8px 0">${esc(report.title)}</h1>${esc(report.period)}</td></tr>
  ${rows.join("")}<tr><td colspan="2" style="padding:16px 14px;border-top:2px solid #cb982b;font-size:12px">${esc(report.foot)}</td></tr></table></body></html>`;
  return {html,text:[...text,report.foot].join("\n")};
}
