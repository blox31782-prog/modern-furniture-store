"use strict";
const db=window.supabase.createClient("https://jodagdvkfixqtrzawnza.supabase.co","sb_publishable_lg1VyuTdLRYNmA1W3jcj5Q_lKl2vgN");
const $=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),money=n=>new Intl.NumberFormat("fa-IR").format(Number(n)||0)+" تومان";
let admin=false,products=[],orders=[];
function msg(id,t,bad=false){$(id).textContent=t;$(id).classList.toggle("error",bad)}
function loginView(){$("login").hidden=false;$("dashboard").hidden=true}
function dashView(){$("login").hidden=true;$("dashboard").hidden=false}
async function verify(){
 const {data:{session}}=await db.auth.getSession();
 if(!session){admin=false;loginView();return false}
 const {data,error}=await db.from("user_roles").select("role").eq("user_id",session.user.id).eq("role","admin").maybeSingle();
 if(error||!data){await db.auth.signOut();admin=false;loginView();msg("loginMsg","این حساب دسترسی مدیریت ندارد.",true);return false}
 admin=true;$("identity").textContent=session.user.email||"مدیر فروشگاه";dashView();await refresh();return true;
}

$("passwordForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!admin)return;
 const f=new FormData(e.currentTarget),current=String(f.get("currentPassword")||""),next=String(f.get("newPassword")||""),confirmPassword=String(f.get("confirmPassword")||"");
 if(next.length<8){msg("passwordMsg","رمز جدید باید حداقل ۸ کاراکتر باشد.",true);return}
 if(next!==confirmPassword){msg("passwordMsg","تکرار رمز جدید با رمز واردشده یکسان نیست.",true);return}
 const {data:{session}}=await db.auth.getSession();if(!session?.user?.email){msg("passwordMsg","نشست ورود معتبر نیست؛ دوباره وارد شوید.",true);return}
 $("passwordBtn").disabled=true;msg("passwordMsg","در حال بررسی رمز فعلی…");
 try{
  const {error:authError}=await db.auth.signInWithPassword({email:session.user.email,password:current});
  if(authError)throw new Error("رمز فعلی نادرست است.");
  const {error}=await db.auth.updateUser({password:next});
  if(error)throw error;
  e.currentTarget.reset();msg("passwordMsg","رمز پنل با موفقیت تغییر کرد.");
 }catch(err){msg("passwordMsg",err.message||"تغییر رمز انجام نشد.",true)}
 finally{$("passwordBtn").disabled=false}
});

$("loginForm").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget),email=String(f.get("email")||"").trim().toLowerCase(),password=String(f.get("password")||"");$("loginBtn").disabled=true;msg("loginMsg","در حال ورود…");try{const {error}=await db.auth.signInWithPassword({email,password});if(error)throw error;await verify()}catch(err){msg("loginMsg",err.message||"ورود انجام نشد.",true)}finally{$("loginBtn").disabled=false}});
$("logout").onclick=async()=>{await db.auth.signOut();admin=false;loginView();$("loginForm").reset();msg("loginMsg","از حساب خارج شدید.")};
db.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){admin=false;loginView()}});
async function refresh(){if(!admin)return;await Promise.all([loadProducts(),loadOrders()]);$("pc").textContent=products.filter(p=>p.is_active).length.toLocaleString("fa-IR");$("oc").textContent=orders.length.toLocaleString("fa-IR");$("lc").textContent=products.filter(p=>p.is_active&&Number(p.stock)<=2).length.toLocaleString("fa-IR")}
async function loadProducts(){const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});if(error){$("productList").innerHTML='<p class="empty">'+esc(error.message)+'</p>';return}products=data||[];$("productList").innerHTML=products.length?products.map(p=>'<article class="product"><img src="'+esc(p.image_url||"")+'" alt=""><div class="meta"><b>'+esc(p.name)+'</b><p>'+money(p.price)+' · موجودی: '+Number(p.stock||0)+' · '+(p.is_active?"فعال":"غیرفعال")+'</p></div><div class="actions"><button class="btn light" data-edit="'+esc(p.id)+'">ویرایش</button><button class="btn danger" data-delete="'+esc(p.id)+'">حذف</button></div></article>').join(""):'<p class="empty">محصولی ثبت نشده است.</p>'}
async function loadOrders(){const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(150);if(error){$("orderList").innerHTML='<p class="empty">'+esc(error.message)+'</p>';return}orders=data||[];$("orderList").innerHTML=orders.length?orders.map(o=>'<article class="order"><div class="orderhead"><b>'+esc(o.customer_name)+' · '+esc(o.phone)+'</b><span>'+new Date(o.created_at).toLocaleString("fa-IR")+'</span></div><p>آدرس: '+esc(o.address)+'<br>اقلام: '+(Array.isArray(o.items)?o.items.map(i=>esc(i.name)+" × "+i.quantity).join("، "):"")+'<br>مبلغ: '+money(o.total)+'</p><label class="field">وضعیت سفارش<select data-status="'+esc(o.id)+'">'+["new","confirmed","processing","shipped","completed","cancelled"].map(s=>'<option value="'+s+'" '+(o.status===s?"selected":"")+'>'+({new:"جدید",confirmed:"تأییدشده",processing:"در حال آماده‌سازی",shipped:"ارسال‌شده",completed:"تکمیل‌شده",cancelled:"لغوشده"}[s])+'</option>').join("")+'</select></label></article>').join(""):'<p class="empty">هنوز سفارشی ثبت نشده است.</p>'}
function reset(){ $("productForm").reset();$("productForm").elements.id.value="";$("productForm").elements.stock.value=0;$("productForm").elements.is_active.checked=true;$("formTitle").textContent="افزودن محصول جدید";msg("productMsg","")}
$("resetBtn").onclick=reset;
$("productForm").addEventListener("submit",async e=>{e.preventDefault();if(!admin)return;const f=new FormData(e.currentTarget),id=String(f.get("id")||""),row={name:String(f.get("name")||"").trim(),category:f.get("category"),price:Number(f.get("price")),stock:Math.max(0,Math.floor(Number(f.get("stock")||0))),image_url:String(f.get("image_url")||"").trim(),description:String(f.get("description")||"").trim(),is_active:f.get("is_active")==="on"};$("saveBtn").disabled=true;msg("productMsg","در حال ذخیره…");try{const r=id?await db.from("products").update(row).eq("id",id):await db.from("products").insert({...row,id:crypto.randomUUID()});if(r.error)throw r.error;reset();msg("productMsg","محصول ذخیره شد.");await refresh()}catch(err){msg("productMsg",err.message||"ذخیره ناموفق بود.",true)}finally{$("saveBtn").disabled=false}});
$("productList").addEventListener("click",async e=>{if(!admin)return;const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const p=products.find(x=>x.id===edit.dataset.edit);if(!p)return;const f=$("productForm");for(const k of ["id","name","category","price","stock","image_url","description"])f.elements[k].value=p[k]??"";f.elements.is_active.checked=!!p.is_active;$("formTitle").textContent="ویرایش محصول";window.scrollTo({top:0,behavior:"smooth"})}if(del&&confirm("این محصول حذف شود؟")){const {error}=await db.from("products").delete().eq("id",del.dataset.delete);if(error)msg("productMsg",error.message,true);else await refresh()}});
$("orderList").addEventListener("change",async e=>{const s=e.target.closest("[data-status]");if(!s||!admin)return;s.disabled=true;const {error}=await db.from("orders").update({status:s.value}).eq("id",s.dataset.status);if(error){alert("ذخیره وضعیت ناموفق بود: "+error.message);await loadOrders()}s.disabled=false});
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===b));$("productsTab").hidden=b.dataset.tab!=="products";$("ordersTab").hidden=b.dataset.tab!=="orders"});
(async()=>{try{await verify()}catch(e){loginView();msg("loginMsg","اتصال به سرویس مدیریت برقرار نشد.",true)}})();