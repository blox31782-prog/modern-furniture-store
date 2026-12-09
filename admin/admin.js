"use strict";
const API="https://jodagdvkfixqtrzawnza.supabase.co/functions/v1/vooda-admin";
const API_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpvZGFnZHZrZml4cXRyemF3bnphIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MzYxMjUsImV4cCI6MjExMjMxMjEyNX0._LGFKAciccloFi8ZRBBxfnpZvy74jqW4aqTIttjDSGI";
const $=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),money=n=>new Intl.NumberFormat("fa-IR").format(Number(n)||0)+" تومان";
let admin=false,products=[],orders=[];
function msg(id,t,bad=false){$(id).textContent=t;$(id).classList.toggle("error",bad)}
function token(){return sessionStorage.getItem("vooda_admin_session")||""}
function setToken(t){if(t)sessionStorage.setItem("vooda_admin_session",t);else sessionStorage.removeItem("vooda_admin_session")}
async function api(action,data={},auth=true){
 const headers={"Content-Type":"application/json","apikey":API_KEY};if(auth&&token())headers.Authorization="Bearer "+token();
 const r=await fetch(API,{method:"POST",headers,body:JSON.stringify({action,...data})});let out={};try{out=await r.json()}catch{}
 if(!r.ok){const err=new Error(out.error||"درخواست انجام نشد.");err.code=out.code||"";err.needsSetup=!!out.needsSetup;throw err}return out;
}
function loginView(){$("login").hidden=false;$("dashboard").hidden=true}
function dashView(){$("login").hidden=true;$("dashboard").hidden=false}
async function verify(){if(!token()){admin=false;loginView();return false}try{await api("session");admin=true;$("identity").textContent="مدیر فروشگاه";dashView();await refresh();return true}catch{setToken("");admin=false;loginView();return false}}
function showBootstrapField(){
 if($("bootstrapSecret"))return;
 const label=document.createElement("label");label.className="field";label.id="bootstrapField";label.textContent="کد یک‌بارمصرف راه‌اندازی";
 const input=document.createElement("input");input.id="bootstrapSecret";input.type="password";input.autocomplete="off";input.required=true;input.dir="ltr";
 label.appendChild(input);$("loginBtn").before(label);$("loginBtn").textContent="ثبت رمز و ورود";
 msg("loginMsg","اگر هنوز این کلید را نساخته‌اید، در Supabase → Edge Function Secrets یک مقدار تصادفی و بلند برای VOODA_BOOTSTRAP_SECRET ذخیره کنید؛ سپس همان مقدار را فقط در این کادر وارد کنید.");
}
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),phone=String(f.get("phone")||"").trim(),password=String(f.get("password")||""),bootstrap=$("bootstrapSecret");
 $("loginBtn").disabled=true;msg("loginMsg","در حال بررسی…");
 try{
  if(bootstrap){
   await api("setup",{phone,password,bootstrapSecret:bootstrap.value},false);
   $("bootstrapField").remove();$("loginBtn").textContent="ورود به پنل مدیریت";
   msg("loginMsg","رمز اولیه با موفقیت ثبت شد؛ در حال ورود…");
  }
  const out=await api("login",{phone,password},false);setToken(out.token);await verify();if(admin)msg("loginMsg","ورود موفق بود.");
 }catch(err){if(err.needsSetup)showBootstrapField();msg("loginMsg",err.message,true)}
 finally{$("loginBtn").disabled=false}
});
$("logout").onclick=async()=>{try{await api("logout")}catch{}setToken("");admin=false;loginView();$("loginForm").reset();msg("loginMsg","از پنل خارج شدید.")};
$("passwordForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!admin)return;const f=new FormData(e.currentTarget),currentPassword=String(f.get("currentPassword")||""),newPassword=String(f.get("newPassword")||""),confirmPassword=String(f.get("confirmPassword")||"");
 if(newPassword.length<12){msg("passwordMsg","رمز جدید باید حداقل ۱۲ کاراکتر باشد.",true);return}if(newPassword!==confirmPassword){msg("passwordMsg","تکرار رمز جدید یکسان نیست.",true);return}
 $("passwordBtn").disabled=true;msg("passwordMsg","در حال تغییر رمز…");try{await api("change_password",{currentPassword,newPassword});e.currentTarget.reset();setToken("");admin=false;loginView();msg("loginMsg","رمز تغییر کرد. لطفاً با رمز جدید دوباره وارد شوید.")}catch(err){msg("passwordMsg",err.message,true)}finally{$("passwordBtn").disabled=false}
});
async function refresh(){if(!admin)return;await Promise.all([loadProducts(),loadOrders()]);$("pc").textContent=products.filter(p=>p.is_active).length.toLocaleString("fa-IR");$("oc").textContent=orders.length.toLocaleString("fa-IR");$("lc").textContent=products.filter(p=>p.is_active&&Number(p.stock)<=2).length.toLocaleString("fa-IR")}
async function loadProducts(){try{const {data}=await api("products_list");products=data||[];$("productList").innerHTML=products.length?products.map(p=>'<article class="product"><img src="'+esc(p.image_url||"")+'" alt=""><div class="meta"><b>'+esc(p.name)+'</b><p>'+money(p.price)+' · موجودی: '+Number(p.stock||0)+' · '+(p.is_active?"فعال":"غیرفعال")+'</p></div><div class="actions"><button class="btn light" data-edit="'+esc(p.id)+'">ویرایش</button><button class="btn danger" data-delete="'+esc(p.id)+'">حذف</button></div></article>').join(""):'<p class="empty">محصولی ثبت نشده است.</p>'}catch(err){$("productList").innerHTML='<p class="empty">'+esc(err.message)+'</p>'}}
async function loadOrders(){try{const {data}=await api("orders_list");orders=data||[];$("orderList").innerHTML=orders.length?orders.map(o=>'<article class="order"><div class="orderhead"><b>'+esc(o.customer_name)+' · '+esc(o.phone)+'</b><span>'+new Date(o.created_at).toLocaleString("fa-IR")+'</span></div><p>آدرس: '+esc(o.address)+'<br>اقلام: '+(Array.isArray(o.items)?o.items.map(i=>esc(i.name)+" × "+i.quantity).join("، "):"")+'<br>مبلغ: '+money(o.total)+'</p><label class="field">وضعیت سفارش<select data-status="'+esc(o.id)+'">'+["new","confirmed","processing","shipped","completed","cancelled"].map(s=>'<option value="'+s+'" '+(o.status===s?"selected":"")+'>'+({new:"جدید",confirmed:"تأییدشده",processing:"در حال آماده‌سازی",shipped:"ارسال‌شده",completed:"تکمیل‌شده",cancelled:"لغوشده"}[s])+'</option>').join("")+'</select></label></article>').join(""):'<p class="empty">هنوز سفارشی ثبت نشده است.</p>'}catch(err){$("orderList").innerHTML='<p class="empty">'+esc(err.message)+'</p>'}}
function reset(){$("productForm").reset();$("productForm").elements.id.value="";$("productForm").elements.stock.value=0;$("productForm").elements.is_active.checked=true;$("formTitle").textContent="افزودن محصول جدید";msg("productMsg","")}
$("resetBtn").onclick=reset;
$("productForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!admin)return;const f=new FormData(e.currentTarget),id=String(f.get("id")||""),row={name:String(f.get("name")||"").trim(),category:f.get("category"),price:Number(f.get("price")),stock:Math.max(0,Math.floor(Number(f.get("stock")||0))),image_url:String(f.get("image_url")||"").trim(),description:String(f.get("description")||"").trim(),is_active:f.get("is_active")==="on"};
 $("saveBtn").disabled=true;msg("productMsg","در حال ذخیره…");try{await api("product_save",{id,row});reset();msg("productMsg","محصول ذخیره شد.");await refresh()}catch(err){msg("productMsg",err.message,true)}finally{$("saveBtn").disabled=false}
});
$("productList").addEventListener("click",async e=>{
 if(!admin)return;const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
 if(edit){const p=products.find(x=>x.id===edit.dataset.edit);if(!p)return;const f=$("productForm");for(const k of ["id","name","category","price","stock","image_url","description"])f.elements[k].value=p[k]??"";f.elements.is_active.checked=!!p.is_active;$("formTitle").textContent="ویرایش محصول";window.scrollTo({top:0,behavior:"smooth"})}
 if(del&&confirm("این محصول حذف شود؟")){try{await api("product_delete",{id:del.dataset.delete});await refresh()}catch(err){msg("productMsg",err.message,true)}}
});
$("orderList").addEventListener("change",async e=>{const s=e.target.closest("[data-status]");if(!s||!admin)return;s.disabled=true;try{await api("order_status",{id:s.dataset.status,status:s.value})}catch(err){alert("ذخیره وضعیت ناموفق بود: "+err.message);await loadOrders()}s.disabled=false});
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===b));$("productsTab").hidden=b.dataset.tab!=="products";$("ordersTab").hidden=b.dataset.tab!=="orders"});
(async()=>{try{await verify()}catch{loginView();msg("loginMsg","اتصال به سرویس مدیریت برقرار نشد.",true)}})();
