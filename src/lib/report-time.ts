export const defaultTime="18:00";
export const minutes=["00","15","30","45"];

// The combined daily report needs a submission window on its own Malaysia date.
export function validTime(value:unknown):value is string {
  return typeof value==="string" && value!=="00:00" && /^(?:[01]\d|2[0-3]):(?:00|15|30|45)$/.test(value);
}

export function clock(time:string){
  const [hour,minute]=time.split(":");
  return (Number(hour)%12||12)+":"+minute+(Number(hour)<12?" AM":" PM");
}

export function cutoffFor(day:string,time:string){
  return new Date(day+"T"+time+":00+08:00");
}
