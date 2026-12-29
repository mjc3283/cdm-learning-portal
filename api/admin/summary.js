const {db,schema,json,validSession}=require("../_lib");
module.exports=async function(req,res){
 if(!validSession(req))return json(res,401,{error:"Unauthorised"});
 try{
  const days=Math.max(1,Math.min(90,Number(req.query.days)||30));await schema();const q=db();
  const totals=await q`SELECT COUNT(*)::int AS events,COUNT(DISTINCT anon_id_hash)::int AS learners,COUNT(DISTINCT session_id)::int AS sessions,COUNT(*) FILTER(WHERE event_type='lesson_open')::int AS lesson_opens,COUNT(*) FILTER(WHERE event_type='quiz_attempt')::int AS quiz_attempts,COUNT(*) FILTER(WHERE event_type='lesson_complete')::int AS completions,COALESCE(SUM(duration_seconds),0)::int AS engagement_seconds FROM cdm_learning_events WHERE occurred_at>=NOW()-(${days}::text||' days')::interval`;
  const bySubject=await q`SELECT subject,COUNT(DISTINCT anon_id_hash)::int AS learners,COUNT(*) FILTER(WHERE event_type='lesson_open')::int AS lesson_opens,COUNT(*) FILTER(WHERE event_type='quiz_attempt')::int AS quiz_attempts,COUNT(*) FILTER(WHERE event_type='lesson_complete')::int AS completions FROM cdm_learning_events WHERE occurred_at>=NOW()-(${days}::text||' days')::interval GROUP BY subject ORDER BY subject`;
  const daily=await q`SELECT TO_CHAR(DATE(occurred_at),'DD Mon') AS day,COUNT(DISTINCT anon_id_hash)::int AS learners,COUNT(*)::int AS events FROM cdm_learning_events WHERE occurred_at>=NOW()-(${days}::text||' days')::interval GROUP BY DATE(occurred_at) ORDER BY DATE(occurred_at)`;
  const lessons=await q`SELECT subject,lesson_id,COUNT(*) FILTER(WHERE event_type='lesson_open')::int AS opens,COUNT(*) FILTER(WHERE event_type='quiz_attempt')::int AS attempts,COUNT(*) FILTER(WHERE event_type='lesson_complete')::int AS completions FROM cdm_learning_events WHERE occurred_at>=NOW()-(${days}::text||' days')::interval AND lesson_id IS NOT NULL GROUP BY subject,lesson_id ORDER BY opens DESC LIMIT 30`;
  return json(res,200,{totals:totals[0],bySubject,daily,lessons,days});
 }catch(e){console.error("CDM admin summary",e.message);return json(res,500,{error:"Unable to load analytics"});}
};