const {db,schema,json,readBody,crypto}=require("./_lib");
const allowed=new Set(["page_view","lesson_open","quiz_attempt","lesson_complete","engagement"]);
module.exports=async function(req,res){
 if(req.method!=="POST")return json(res,405,{error:"Method not allowed"});
 try{
  const b=await readBody(req);const subject=b.subject;const type=b.event_type;
  if(!["RM","MS"].includes(subject)||!allowed.has(type))return json(res,400,{error:"Invalid event"});
  const anon=String(b.anon_id||"");const session=String(b.session_id||"");
  if(!/^[a-zA-Z0-9_-]{20,100}$/.test(anon)||!/^[a-zA-Z0-9_-]{12,100}$/.test(session))return json(res,400,{error:"Invalid anonymous session"});
  const lesson=typeof b.lesson_id==="string"?b.lesson_id.slice(0,160):null;
  const duration=Number.isInteger(b.duration_seconds)?Math.max(0,Math.min(3600,b.duration_seconds)):null;
  const hash=crypto.createHash("sha256").update(anon).digest("hex");
  await schema();const q=db();
  await q`INSERT INTO cdm_learning_events(subject,event_type,lesson_id,anon_id_hash,session_id,duration_seconds,metadata)
  VALUES(${subject},${type},${lesson},${hash},${session.slice(0,100)},${duration},'{}'::jsonb)`;
  return json(res,200,{ok:true});
 }catch(e){console.error("CDM event error",e.message);return json(res,500,{error:"Unable to record event"});}
};