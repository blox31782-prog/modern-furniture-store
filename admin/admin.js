"use strict";
const API="https://jodagdvkfixqtrzawnza.supabase.co/functions/v1/vooda-admin";
const API_KEY="sb_publishable_lg1VyuTdLRYNmA1W3jcj5Q_lKl2vgdN";
const $=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),money=n=>new Intl.NumberFormat("fa-IR").format(Number(n)||0)+" تومان",date=s=>s?new Date(s).toLocaleString("fa-IR"):"—";
let owner=false,products=[],orders=[],customers=[],tickets=[],discounts=[],activeTicket="";
function message(id,text,error=false){const e=$(id);if(!e)return;e.textContent=text;e.classList.toggle("error",error)}
function token(){return sessionStorage.getItem("vooda_admin_session")||""}
function setToken(v){if(v)sessionStorage.setItem("vooda_admin_session",v);else sessionStorage.removeItem("vooda_admin_session")}
async function api(action,data={},auth=true){
 const h={"Content-Type":"application/json","apikey":API_KEY};if(auth&&token())h.Authorization="Bearer "+token();
 let res;try{res=await fetch(API,{method:"POST",headers:h,body:JSON.stringify({action,...data})})}catch(e){throw new Error("ارتباط با سرور برقرار نشد. اتصال اینترنت و وضعیت Supabase را بررسی کنید.")}
 let out={};try{out=await res.json()}catch{}
 if(!res.ok){const e=new Error(out.error||"درخواست انجام نشد.");e.code=out.code||"";e.needsSetup=!!out.needsSetup;throw e}return out;
}
function loginView(){$("login").hidden=false;$("dashboard").hidden=true}
function dashboardView(){$("login").hidden=true;$("dashboard").hidden=false}
function showSetup(){
 if($("bootstrapSecret"))return;
 const label=document.createElement("label");label.className="field";label.id="bootstrapField";label.textContent="کد یک‌بارمصرف راه‌اندازی";
 const input=document.createElement("input");input.id="bootstrapSecret";input.type="password";input.required=true;input.autocomplete="off";input.dir="ltr";label.append(input);$("loginBtn").before(label);$("loginBtn").textContent="ثبت رمز و ورود";
 message("loginMsg","راه‌اندازی اولیه: کد VOODA_BOOTSTRAP_SECRET را در تنظیمات محرمانه Edge Function وارد کنید و سپس همین‌جا استفاده کنید.");
}
async function verify(){
 if(!token()){owner=false;loginView();return false}
 try{await api("session");owner=true;dashboardView();await refreshAll();return true}catch(e){setToken("");owner=false;loginView();message("loginMsg",e.message,true);return false}
}
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),phone=String(f.get("phone")||"").trim(),password=String(f.get("password")||""),bootstrap=$("bootstrapSecret");
 $("loginBtn").disabled=true;message("loginMsg","در حال بررسی اطلاعات ورود…");
 try{
  if(bootstrap){await api("setup",{phone,password,bootstrapSecret:bootstrap.value},false);$("bootstrapField").remove();$("loginBtn").textContent="ورود به پنل مدیریت"}
  const r=await api("login",{phone,password},false);setToken(r.token);await verify();message("loginMsg","ورود موفق بود.")
 }catch(err){if(err.needsSetup||err.code==="NEEDS_SETUP")showSetup();message("loginMsg",err.message,true)}
 finally{$("loginBtn").disabled=false}
});
$("logout").onclick=async()=>{try{await api("logout")}catch{}setToken("");owner=false;loginView();$("loginForm").reset();message("loginMsg","از پنل خارج شدید.")};
$("themeToggle").onclick=()=>{const t=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=t;localStorage.setItem("vooda-admin-theme",t);$("themeToggle").textContent=t==="dark"?"☀":"☾"};
(function(){const t=localStorage.getItem("vooda-admin-theme")||"light";document.documentElement.dataset.theme=t;$("themeToggle").textContent=t==="dark"?"☀":"☾"})();
function showTab(tab){document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));document.querySelectorAll("[data-panel]").forEach(p=>p.hidden=p.dataset.panel!==tab);if(tab==="customers")loadCustomers();if(tab==="support")loadTickets();if(tab==="discounts")loadDiscounts();if(tab==="settings")loadSettings()}
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
async function refreshAll(){if(!owner)return;await Promise.all([loadProducts(),loadOrders()]);updateStats()}
function updateStats(){
 $("salesTotal").textContent=money(orders.reduce((s,o)=>s+(Number(o.total)||0),0));
 $("orderCount").textContent=orders.length.toLocaleString("fa-IR");
 $("productCount").textContent=products.filter(p=>p.is_active).length.toLocaleString("fa-IR");
 $("lowStock").textContent=products.filter(p=>p.is_active&&Number(p.stock)<=2).length.toLocaleString("fa-IR");
}
async function loadProducts(){
 try{products=(await api("products_list")).data||[];$("products").innerHTML=products.map(p=>'<tr><td><strong>'+esc(p.name)+'</strong></td><td>'+esc(p.category)+'</td><td>'+money(p.price)+'</td><td>'+Number(p.stock||0).toLocaleString("fa-IR")+'</td><td><span class="status '+(p.is_active?"good":"bad")+'">'+(p.is_active?"فعال":"غیرفعال")+'</span></td><td><div class="actions"><button class="btn light" data-edit-product="'+esc(p.id)+'">ویرایش</button><button class="btn danger" data-delete-product="'+esc(p.id)+'">حذف</button></div></td></tr>').join("")||'<tr><td colspan="6" class="empty">محصولی ثبت نشده است.</td></tr>'}catch(e){$("products").innerHTML='<tr><td colspan="6" class="empty">'+esc(e.message)+'</td></tr>'}
}
async function loadOrders(){
 try{orders=(await api("orders_list")).data||[];$("orders").innerHTML=orders.map(o=>'<tr><td>'+esc(o.customer_name)+'</td><td dir="ltr">'+esc(o.phone)+'</td><td>'+esc((Array.isArray(o.items)?o.items.map(i=>(i.name||"محصول")+" × "+(i.quantity||1)).join("، "):"—"))+'</td><td>'+money(o.total)+'</td><td>'+date(o.created_at)+'</td><td><select data-order-status="'+esc(o.id)+'">'+[["new","جدید"],["confirmed","تأییدشده"],["processing","در حال آماده‌سازی"],["shipped","ارسال‌شده"],["completed","تکمیل‌شده"],["cancelled","لغوشده"]].map(([v,l])=>'<option value="'+v+'" '+(o.status===v?"selected":"")+'>'+l+'</option>').join("")+'</select></td></tr>').join("")||'<tr><td colspan="6" class="empty">هنوز سفارشی ثبت نشده است.</td></tr>'}catch(e){$("orders").innerHTML='<tr><td colspan="6" class="empty">'+esc(e.message)+'</td></tr>'}
 updateStats();
}
$("refreshOrders").onclick=loadOrders;
$("orders").addEventListener("change",async e=>{const el=e.target.closest("[data-order-status]");if(!el||!owner)return;el.disabled=true;try{await api("order_status",{id:el.dataset.orderStatus,status:el.value})}catch(err){alert(err.message);await loadOrders()}finally{el.disabled=false}});
function resetProduct(){$("productForm").reset();$("productForm").elements.id.value="";$("productForm").elements.stock.value=0;$("productForm").elements.is_active.checked=true;$("productFormTitle").textContent="افزودن محصول";message("productMsg","")}
$("resetProduct").onclick=resetProduct;
$("productForm").addEventListener("submit",async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),row={name:String(f.get("name")||"").trim(),category:String(f.get("category")||"").trim(),price:Number(f.get("price")),stock:Math.max(0,Math.floor(Number(f.get("stock")||0))),image_url:String(f.get("image_url")||"").trim(),description:String(f.get("description")||"").trim(),is_active:f.get("is_active")==="on"};
 $("saveProduct").disabled=true;message("productMsg","در حال ذخیره…");
 try{await api("product_save",{id:f.get("id"),row});resetProduct();message("productMsg","محصول ذخیره شد.");await loadProducts();updateStats()}catch(err){message("productMsg",err.message,true)}finally{$("saveProduct").disabled=false}
});
$("products").addEventListener("click",async e=>{
 const edit=e.target.closest("[data-edit-product]"),del=e.target.closest("[data-delete-product]");
 if(edit){const p=products.find(x=>x.id===edit.dataset.editProduct);if(!p)return;const f=$("productForm");for(const k of ["id","name","category","price","stock","image_url","description"])f.elements[k].value=p[k]??"";f.elements.is_active.checked=!!p.is_active;$("productFormTitle").textContent="ویرایش محصول";window.scrollTo({top:0,behavior:"smooth"})}
 if(del&&confirm("محصول حذف شود؟")){try{await api("product_delete",{id:del.dataset.deleteProduct});await loadProducts();updateStats()}catch(err){message("productMsg",err.message,true)}}
});
async function loadCustomers(){
 try{const rows=(await api("orders_list")).data||[],map=new Map();for(const o of rows){const key=String(o.phone||"").trim();if(!key)continue;const c=map.get(key)||{customer_name:o.customer_name,phone:key,orders:0,total:0,last_order:o.created_at};c.orders++;c.total+=Number(o.total)||0;map.set(key,c)}customers=[...map.values()];renderCustomers()}catch(e){$("customers").innerHTML='<tr><td colspan="5" class="empty">'+esc(e.message)+'</td></tr>'}
}
function renderCustomers(){const q=$("customerSearch").value.trim().toLowerCase();const rows=customers.filter(c=>(c.customer_name+" "+c.phone).toLowerCase().includes(q));$("customers").innerHTML=rows.map(c=>'<tr><td>'+esc(c.customer_name)+'</td><td dir="ltr">'+esc(c.phone)+'</td><td>'+Number(c.orders).toLocaleString("fa-IR")+'</td><td>'+money(c.total)+'</td><td>'+date(c.last_order)+'</td></tr>').join("")||'<tr><td colspan="5" class="empty">مشتری‌ای پیدا نشد.</td></tr>'}
$("customerSearch").addEventListener("input",renderCustomers);
async function loadTickets(){
 try{tickets=(await api("tickets_list")).data||[];$("tickets").innerHTML=tickets.map(t=>'<article class="ticket"><div class="ticket-head"><div><b>'+esc(t.subject)+'</b><p class="muted">'+esc(t.customer_name)+' · '+esc(t.phone)+' · '+date(t.created_at)+'</p></div><span class="status">'+({open:"باز",pending:"در انتظار مشتری",closed:"بسته"}[t.status]||t.status)+'</span></div><div class="actions"><button class="btn light" data-open-ticket="'+esc(t.id)+'">مشاهده گفتگو</button><select data-ticket-status="'+esc(t.id)+'"><option value="open" '+(t.status==="open"?"selected":"")+'>باز</option><option value="pending" '+(t.status==="pending"?"selected":"")+'>در انتظار مشتری</option><option value="closed" '+(t.status==="closed"?"selected":"")+'>بسته</option></select></div></article>').join("")||'<p class="empty">درخواست پشتیبانی ثبت نشده است.</p>'}catch(e){$("tickets").innerHTML='<p class="empty">'+esc(e.message)+'</p>'}
}
$("refreshTickets").onclick=loadTickets;
$("tickets").addEventListener("click",async e=>{const b=e.target.closest("[data-open-ticket]");if(!b)return;activeTicket=b.dataset.openTicket;const t=tickets.find(x=>x.id===activeTicket);$("ticketTitle").textContent="گفتگو: "+(t?.subject||"");$("ticketThread").hidden=false;await loadThread()});
$("tickets").addEventListener("change",async e=>{const s=e.target.closest("[data-ticket-status]");if(!s)return;try{await api("ticket_status",{id:s.dataset.ticketStatus,status:s.value});await loadTickets()}catch(err){alert(err.message)}});
async function loadThread(){try{const data=(await api("ticket_messages",{ticket_id:activeTicket})).data||[];$("ticketMessages").innerHTML=data.map(m=>'<div class="message '+(m.sender==="owner"?"owner":"")+'"><small>'+(m.sender==="owner"?"پاسخ فروشگاه":"مشتری")+" · "+date(m.created_at)+'</small><p>'+esc(m.body)+'</p></div>').join("")||'<p class="empty">پیامی ثبت نشده است.</p>'}catch(e){message("ticketMsg",e.message,true)}}
$("sendTicketReply").onclick=async()=>{const body=$("ticketReply").value.trim();if(!activeTicket||!body)return; $("sendTicketReply").disabled=true;try{await api("ticket_reply",{ticket_id:activeTicket,body});$("ticketReply").value="";await loadThread();await loadTickets();message("ticketMsg","پاسخ ارسال شد.")}catch(e){message("ticketMsg",e.message,true)}finally{$("sendTicketReply").disabled=false}};
async function loadDiscounts(){try{discounts=(await api("discounts_list")).data||[];$("discounts").innerHTML=discounts.map(d=>'<tr><td><b dir="ltr">'+esc(d.code)+'</b></td><td>'+(d.discount_type==="percent"?"درصدی":"مبلغ ثابت")+'</td><td>'+(d.discount_type==="percent"?Number(d.value).toLocaleString("fa-IR")+"٪":money(d.value))+'</td><td>'+Number(d.used_count||0).toLocaleString("fa-IR")+(d.max_uses?" / "+d.max_uses:"")+'</td><td><span class="status '+(d.is_active?"good":"bad")+'">'+(d.is_active?"فعال":"غیرفعال")+'</span></td><td><div class="actions"><button class="btn light" data-edit-discount="'+esc(d.id)+'">ویرایش</button><button class="btn danger" data-delete-discount="'+esc(d.id)+'">حذف</button></div></td></tr>').join("")||'<tr><td colspan="6" class="empty">کدی ثبت نشده است.</td></tr>'}catch(e){$("discounts").innerHTML='<tr><td colspan="6" class="empty">'+esc(e.message)+'</td></tr>'}}
$("discountForm").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget),row={code:f.get("code"),discount_type:f.get("discount_type"),value:Number(f.get("value")),min_total:Number(f.get("min_total")||0),max_uses:f.get("max_uses")||null,expires_at:f.get("expires_at")?new Date(f.get("expires_at")).toISOString():null,is_active:f.get("is_active")==="on"};$("saveDiscount").disabled=true;try{await api("discount_save",{id:f.get("id"),row});e.currentTarget.reset();e.currentTarget.elements.id.value="";e.currentTarget.elements.min_total.value=0;e.currentTarget.elements.is_active.checked=true;message("discountMsg","کد تخفیف ذخیره شد.");await loadDiscounts()}catch(err){message("discountMsg",err.message,true)}finally{$("saveDiscount").disabled=false}});
$("discounts").addEventListener("click",async e=>{const edit=e.target.closest("[data-edit-discount]"),del=e.target.closest("[data-delete-discount]");if(edit){const d=discounts.find(x=>x.id===edit.dataset.editDiscount),f=$("discountForm");if(!d)return;for(const k of ["id","code","discount_type","value","min_total","max_uses"])f.elements[k].value=d[k]??"";f.elements.expires_at.value=d.expires_at?new Date(d.expires_at).toISOString().slice(0,16):"";f.elements.is_active.checked=!!d.is_active;window.scrollTo({top:0,behavior:"smooth"})}if(del&&confirm("این کد تخفیف حذف شود؟")){try{await api("discount_delete",{id:del.dataset.deleteDiscount});await loadDiscounts()}catch(err){message("discountMsg",err.message,true)}}});
async function loadSettings(){try{const d=(await api("settings_get")).data||{},f=$("settingsForm");for(const k of ["store_name","payment_card","payment_holder","payment_note","support_contact"])f.elements[k].value=d[k]??""}catch(e){message("settingsMsg",e.message,true)}}
$("settingsForm").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget),row={store_name:f.get("store_name"),payment_card:f.get("payment_card"),payment_holder:f.get("payment_holder"),payment_note:f.get("payment_note"),support_contact:f.get("support_contact")};$("saveSettings").disabled=true;try{await api("settings_save",{row});message("settingsMsg","تنظیمات ذخیره شد.")}catch(err){message("settingsMsg",err.message,true)}finally{$("saveSettings").disabled=false}});
$("passwordForm").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget),currentPassword=String(f.get("currentPassword")||""),newPassword=String(f.get("newPassword")||"");if(newPassword.length<12||newPassword!==f.get("confirmPassword")){message("passwordMsg","رمز جدید باید حداقل ۱۲ کاراکتر باشد و تکرار آن یکسان باشد.",true);return} $("changePassword").disabled=true;try{await api("change_password",{currentPassword,newPassword});setToken("");owner=false;loginView();$("loginForm").reset();message("loginMsg","رمز تغییر کرد؛ با رمز جدید دوباره وارد شوید.")}catch(err){message("passwordMsg",err.message,true)}finally{$("changePassword").disabled=false}});
(async()=>{await verify()})();
