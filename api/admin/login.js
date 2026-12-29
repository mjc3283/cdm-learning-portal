const {json,readBody,crypto}=require("../_lib");
const scrypt=(p,s)=>new Promise((resolve,reject)=>crypto.scrypt(p,s,64,{N:16384,r:8,p:1},(e,k)=>e?reject(e):resolve(k)));
module.exports=async function(req,res){
 if(req.method!=="POST")return json(res,405,{error:"Method not allowed"});
 try{
  const b=await readBody(req);const username=String(b.username||"");const password=String(b.password||"");
  const [alg,n,r,p,salt,stored]=(process.env.ADMIN_PASSWORD_HASH||"").split("$");
  if(!process.env.ADMIN_USERNAME||!process.env.ADMIN_PASSWORD_HASH||!process.env.SESSION_SECRET)return json(res,503,{error:"Admin login is not configured"});
  let ok=false;
  if(alg==="scrypt"&&n==="16384"&&r==="8"&&p==="1"){
   const actual=await scrypt(password,Buffer.from(salt,"base64"));
   const expected=Buffer.from(stored,"base64");
   ok=username===process.env.ADMIN_USERNAME&&actual.length===expected.length&&crypto.timingSafeEqual(actual,expected);
  }
  if(!ok)return json(res,401,{error:"Invalid username or password"});
  const payload=Buffer.from(JSON.stringify({sub:"cdm-admin",exp:Date.now()+8*60*60*1000})).toString("base64url");
  const sig=crypto.createHmac("sha256",process.env.SESSION_SECRET).update(payload).digest("base64url");
  res.setHeader("Set-Cookie","cdm_admin="+payload+"."+sig+"; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=28800");
  return json(res,200,{ok:true});
 }catch(e){return json(res,400,{error:"Invalid request"});}
};