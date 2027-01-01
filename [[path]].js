const json = (data, status=200) => new Response(JSON.stringify(data), {status, headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const fail = (message,status=400)=>json({error:message},status);
const now = ()=>new Date().toISOString();
async function body(req){try{return await req.json()}catch{return null}}
function admin(req,env){return !!env.ADMIN_PASSWORD && req.headers.get("X-Admin-Password")===env.ADMIN_PASSWORD}
function code(){const a=new Uint8Array(6);crypto.getRandomValues(a);return "DDZ-"+Array.from(a,x=>x.toString(16).padStart(2,"0")).join("").toUpperCase()}
export async function onRequest({request,env}) {
  if(!env.DB) return fail("قاعدة البيانات غير مربوطة. راجع ملف README.",500);
  const url=new URL(request.url), parts=url.pathname.replace(/^\/api\/?/,"").split("/").filter(Boolean);
  const method=request.method;
  try{
    if(parts[0]==="packages" && method==="GET"){
      const {results}=await env.DB.prepare("SELECT id,label,diamonds,price_dzd,active FROM packages ORDER BY sort_order,id").all();
      return json({packages:results});
    }
    if(parts[0]==="orders" && parts.length===1 && method==="POST"){
      const b=await body(request); if(!b) return fail("بيانات الطلب غير صالحة.");
      const pid=String(b.player_id||"").trim(), pm=String(b.payment_method||"");
      if(!/^[0-9]{5,20}$/.test(pid)) return fail("معرّف اللاعب غير صالح.");
      if(!["CCP","BaridiMob","Other"].includes(pm)) return fail("طريقة الدفع غير صالحة.");
      const p=await env.DB.prepare("SELECT id,label,diamonds,price_dzd FROM packages WHERE id=? AND active=1").bind(Number(b.package_id)).first();
      if(!p) return fail("الباقة غير متاحة.");
      const c=code(), created=now();
      await env.DB.prepare("INSERT INTO orders(code,player_id,package_id,package_label,diamonds,price_dzd,payment_method,payment_reference,payment_status,fulfillment_status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
        .bind(c,pid,p.id,p.label,p.diamonds,p.price_dzd,pm,String(b.payment_reference||"").slice(0,100),"pending","waiting",created).run();
      return json({order:{code:c,created_at:created}},201);
    }
    if(parts[0]==="orders" && parts.length===2 && method==="GET"){
      const o=await env.DB.prepare("SELECT code,package_label,diamonds,price_dzd,payment_method,payment_status,fulfillment_status,created_at FROM orders WHERE code=?").bind(parts[1]).first();
      return o?json({order:o}):fail("لم نعثر على هذا الطلب.",404);
    }
    if(parts[0]==="admin" && parts[1]==="orders" && parts.length===2 && method==="GET"){
      if(!admin(request,env)) return fail("غير مصرح.",401);
      const {results}=await env.DB.prepare("SELECT id,code,player_id,package_label,diamonds,price_dzd,payment_method,payment_reference,payment_status,fulfillment_status,created_at FROM orders ORDER BY id DESC LIMIT 200").all();
      return json({orders:results});
    }
    if(parts[0]==="admin" && parts[1]==="orders" && parts.length===3 && method==="PATCH"){
      if(!admin(request,env)) return fail("غير مصرح.",401);
      const b=await body(request); if(!b) return fail("بيانات غير صالحة.");
      const ps=["pending","verified","rejected"], fs=["waiting","processing","completed","cancelled"];
      if(!ps.includes(b.payment_status)||!fs.includes(b.fulfillment_status)) return fail("حالة غير صالحة.");
      const r=await env.DB.prepare("UPDATE orders SET payment_status=?,fulfillment_status=?,updated_at=? WHERE id=?")
        .bind(b.payment_status,b.fulfillment_status,now(),Number(parts[2])).run();
      return r.meta.changes?json({ok:true}):fail("الطلب غير موجود.",404);
    }
    return fail("المسار غير موجود.",404);
  }catch(e){return fail("حدث خطأ داخلي أثناء معالجة الطلب.",500)}
}