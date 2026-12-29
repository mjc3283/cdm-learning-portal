const { neon } = require("@neondatabase/serverless");
const crypto = require("node:crypto");
let sql;
function db(){ if(!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured"); return sql ||= neon(process.env.DATABASE_URL); }
async function schema(){
 const q=db();
 await q`CREATE TABLE IF NOT EXISTS cdm_learning_events (
 id BIGSERIAL PRIMARY KEY, occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 subject TEXT NOT NULL CHECK(subject IN ('RM','MS')), event_type TEXT NOT NULL,
 lesson_id TEXT, anon_id_hash TEXT NOT NULL, session_id TEXT NOT NULL,
 duration_seconds INTEGER, metadata JSONB NOT NULL DEFAULT '{}'::jsonb
 )`;
 await q`CREATE INDEX IF NOT EXISTS cdm_events_time_idx ON cdm_learning_events(occurred_at)`;
 await q`CREATE INDEX IF NOT EXISTS cdm_events_anon_idx ON cdm_learning_events(anon_id_hash)`;
}
function json(res,status,obj){res.statusCode=status;res.setHeader("Content-Type","application/json; charset=utf-8");res.setHeader("Cache-Control","no-store");res.end(JSON.stringify(obj));}
function cookie(req,name){const s=req.headers.cookie||"";const m=s.match(new RegExp("(?:^|; )"+name+"=([^;]*)"));return m?decodeURIComponent(m[1]):"";}
function sign(value){return crypto.createHmac("sha256",process.env.SESSION_SECRET).update(value).digest("base64url");}
function validSession(req){try{const [payload,sig]=cookie(req,"cdm_admin").split(".");if(!payload||!sig||!process.env.SESSION_SECRET)return false;const expected=sign(payload);return crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expected))&&JSON.parse(Buffer.from(payload,"base64url").toString()).exp>Date.now();}catch{return false;}}
async function readBody(req){let data="";for await(const c of req)data+=c;if(data.length>12000)throw new Error("Request too large");return JSON.parse(data||"{}");}
module.exports={db,schema,json,cookie,sign,validSession,readBody,crypto};