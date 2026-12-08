const SUPABASE_URL = "https://jodagdvkfixqtrzawnza.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_lg1VyuTdLRYNmA1W3jcj5Q_lKl2vgN";
const db = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let products = [
{id:"s1",name:"کاناپه آوید",category:"sofa",desc:"پارچه لینن · رنگ شیری",price:48500000,image:"https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80",tag:"پرفروش"},
{id:"s2",name:"مبل راحتی رُما",category:"sofa",desc:"فرم مینیمال · خاکی",price:62900000,image:"https://images.unsplash.com/photo-1550254478-ead40cc54513?auto=format&fit=crop&w=900&q=80",tag:"جدید"},
{id:"c1",name:"صندلی نُوا",category:"chair",desc:"چوب طبیعی · روکش کرم",price:12900000,image:"https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=80",tag:""},
{id:"c2",name:"صندلی غذاخوری لاین",category:"chair",desc:"چوب بلوط · طراحی ساده",price:8900000,image:"https://images.unsplash.com/photo-1598300056393-4aac492f4344?auto=format&fit=crop&w=900&q=80",tag:""},
{id:"t1",name:"میز جلو مبلی آرت",category:"table",desc:"چوب گردو · پرداخت مات",price:16500000,image:"https://images.unsplash.com/photo-1499933374294-4584851497cc?auto=format&fit=crop&w=900&q=80",tag:""},
{id:"t2",name:"میز کنار مبلی سِت",category:"table",desc:"سنگ روشن · فلز شامپاینی",price:7400000,image:"https://images.unsplash.com/photo-1499933374294-4584851497cc?auto=format&fit=crop&w=900&q=80",tag:""},
{id:"l1",name:"چراغ رومیزی اِل",category:"lighting",desc:"فلز برس‌خورده · نور گرم",price:5200000,image:"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",tag:""},
{id:"l2",name:"آویز سقفی اورا",category:"lighting",desc:"شیشه مات · نور ملایم",price:6800000,image:"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",tag:""}
];
let cart = (()=>{try{const v=JSON.parse(localStorage.getItem("vooda-cart")||"[]");return Array.isArray(v)?v.filter(x=>x&&typeof x.id==="string"&&Number.isInteger(x.qty)&&x.qty>0):[]}catch{return []}})(), category="all";
const toman=n=>new Intl.NumberFormat("fa-IR").format(n)+" تومان";
function renderProducts(){const q=(document.getElementById("searchInput").value||"").trim();const list=products.filter(p=>(category==="all"||p.category===category)&&(!q||(p.name+p.desc).includes(q)));document.getElementById("productGrid").innerHTML=list.map(p=>`<article class="product-card"><div class="product-image"><img loading="lazy" src="${escapeHTML(p.image||"")}" alt="${escapeHTML(p.name)}">${p.tag?`<span class="product-tag">${escapeHTML(p.tag)}</span>`:""}</div><div class="product-info"><div><h3>${escapeHTML(p.name)}</h3><p>${escapeHTML(p.desc||"")}</p><button class="add-btn" data-add="${escapeHTML(p.id)}" ${Number(p.stock??999999)<=0?"disabled":""}>${Number(p.stock??999999)<=0?"ناموجود":"افزودن به سبد +"}</button></div><span class="price">${toman(p.price)}</span></div></article>`).join("")||'<p class="empty-cart">محصولی با این مشخصات پیدا نشد.</p>'}
function saveCart(){localStorage.setItem("vooda-cart",JSON.stringify(cart));renderCart()}
function renderCart(){const el=document.getElementById("cartItems");document.getElementById("cartCount").textContent=cart.reduce((s,x)=>s+x.qty,0).toLocaleString("fa-IR");el.innerHTML=cart.length?cart.map(x=>{const p=products.find(p=>p.id===x.id);if(!p)return "";return `<div class="cart-line"><img src="${escapeHTML(p.image||"")}" alt=""><div style="flex:1"><h4>${escapeHTML(p.name)}</h4><p>${toman(p.price)}</p><div class="qty"><button data-qty="${p.id}" data-delta="-1">−</button><span>${x.qty.toLocaleString("fa-IR")}</span><button data-qty="${p.id}" data-delta="1">+</button></div></div></div>`}).join(""):'<div class="empty-cart">سبد خرید شما هنوز خالی است.</div>';document.getElementById("cartTotal").textContent=toman(cart.reduce((s,x)=>s+(products.find(p=>p.id===x.id)?.price||0)*x.qty,0))}
document.addEventListener("click",e=>{const add=e.target.closest("[data-add]");if(add){const id=add.dataset.add;const item=cart.find(x=>x.id===id);item?item.qty++:cart.push({id,qty:1});saveCart();openCart()}const qty=e.target.closest("[data-qty]");if(qty){const item=cart.find(x=>x.id===qty.dataset.qty);item.qty+=Number(qty.dataset.delta);if(item.qty<=0)cart=cart.filter(x=>x!==item);saveCart()}});
document.getElementById("filters").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;category=b.dataset.category;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));renderProducts()});
document.getElementById("searchInput").addEventListener("input",renderProducts);
function openCart(){document.getElementById("cartDrawer").classList.add("open");document.getElementById("drawerBackdrop").classList.add("show")}
function closeCart(){document.getElementById("cartDrawer").classList.remove("open");document.getElementById("drawerBackdrop").classList.remove("show")}
document.getElementById("cartToggle").onclick=openCart;document.getElementById("closeCart").onclick=closeCart;document.getElementById("drawerBackdrop").onclick=closeCart;
document.getElementById("searchToggle").onclick=()=>{document.getElementById("searchInput").focus();document.getElementById("collection").scrollIntoView({behavior:"smooth"})};
document.getElementById("menuToggle").onclick=()=>document.getElementById("mainNav").classList.toggle("open");
document.getElementById("checkoutBtn").onclick=()=>{if(!cart.length)return;document.getElementById("checkoutModal").classList.add("show")};
document.getElementById("closeCheckout").onclick=()=>document.getElementById("checkoutModal").classList.remove("show");
document.getElementById("checkoutForm").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,fd=new FormData(form),msg=document.getElementById("checkoutMessage");const order={p_customer_name:String(fd.get("customer_name")||"").trim(),p_phone:String(fd.get("phone")||"").trim(),p_address:String(fd.get("address")||"").trim(),p_notes:String(fd.get("notes")||"").trim()||null,p_items:cart.map(x=>({product_id:x.id,quantity:x.qty}))};const btn=form.querySelector("button[type=submit]");btn.disabled=true;msg.textContent="در حال ثبت درخواست…";try{if(db){const {data,error}=await db.rpc("place_order",order);if(error)throw error;msg.textContent="درخواست شما با شماره پیگیری "+String(data).slice(0,8)+" ثبت شد. برای هماهنگی با شما تماس می‌گیریم."}else{const orders=JSON.parse(localStorage.getItem("vooda-orders")||"[]");orders.push({...order,created_at:new Date().toISOString()});localStorage.setItem("vooda-orders",JSON.stringify(orders));msg.textContent="درخواست به‌صورت آزمایشی در همین مرورگر ذخیره شد؛ اتصال پایگاه داده هنوز آماده نیست."}cart=[];saveCart();form.reset()}catch(err){console.error(err);msg.textContent="ثبت آنلاین انجام نشد. لطفاً بعداً دوباره تلاش کنید یا تلفنی تماس بگیرید."}finally{btn.disabled=false}});
document.getElementById("newsletterForm").addEventListener("submit",e=>{e.preventDefault();alert("ممنون از همراهی شما! عضویت شما ثبت شد.")});
renderProducts();renderCart();

// --- Supabase Auth & admin dashboard ---
let currentUser=null, isAdmin=false, authMode="login", pendingPhone="";
const authModal=document.getElementById("authModal"), adminModal=document.getElementById("adminModal");
function setAuthMessage(text){document.getElementById("authMessage").textContent=text}
function setAdminMessage(text){document.getElementById("productMessage").textContent=text}
function openAuth(){authModal.classList.add("show")}
function closeAuth(){authModal.classList.remove("show")}
document.getElementById("accountToggle").onclick=openAuth;
document.getElementById("closeAuth").onclick=closeAuth;
function setAuthMode(mode){
 authMode=mode;
 document.querySelectorAll("[data-auth-mode]").forEach(b=>{const active=b.dataset.authMode===mode;b.classList.toggle("active",active);b.setAttribute("aria-selected",String(active))});
 document.getElementById("authTitle").textContent=mode==="login"?"ورود به حساب":"ساخت حساب کاربری";
 document.getElementById("authSubmit").textContent=mode==="login"?"ورود":"ثبت‌نام";
 document.querySelector('#authForm input[name=password]').autocomplete=mode==="login"?"current-password":"new-password";
 document.getElementById("otpField").hidden=true;
 document.querySelector('#authForm input[name=otp]').required=false;
 document.getElementById("authSubmit").dataset.action=mode;
 setAuthMessage("");
}
document.querySelectorAll("[data-auth-mode]").forEach(b=>b.addEventListener("click",()=>setAuthMode(b.dataset.authMode)));
document.getElementById("authForm").addEventListener("submit",async e=>{
 e.preventDefault();
 if(!db){setAuthMessage("اتصال به سرویس حساب کاربری برقرار نیست.");return}
 const form=e.currentTarget, f=new FormData(form);
 const phone=String(f.get("phone")||"").replace(/[\\s()-]/g,""), password=String(f.get("password")||"");
 const btn=document.getElementById("authSubmit");
 btn.disabled=true;setAuthMessage("در حال پردازش…");
 try{
  if(document.getElementById("otpField").hidden===false){
   const token=String(f.get("otp")||"").trim();
   if(!token)throw new Error("کد پیامک را وارد کنید.");
   const {error}=await db.auth.verifyOtp({phone:pendingPhone,token,type:"sms"});
   if(error)throw error;
   document.getElementById("otpField").hidden=true;
   setAuthMode("login");
   await refreshAuth();
   setAuthMessage("شماره تلفن تأیید شد. اکنون می‌توانید وارد شوید.");
  }else if(authMode==="signup"){
   const {data,error}=await db.auth.signUp({phone,password});
   if(error)throw error;
   if(data.session){await refreshAuth();setAuthMessage("حساب شما با موفقیت ساخته شد.");setTimeout(closeAuth,800)}
   else{
    pendingPhone=phone;
    document.getElementById("otpField").hidden=false;
    document.querySelector('#authForm input[name=otp]').required=true;
    setAuthMessage("کد تأیید به شماره شما ارسال شد؛ آن را وارد کنید.");
   }
  }else{
   const {error}=await db.auth.signInWithPassword({phone,password});
   if(error)throw error;
   await refreshAuth();
   if(new URLSearchParams(location.search).get("admin")==="1"){
    if(!isAdmin)throw new Error("این حساب دسترسی مدیریت ندارد. با حساب مدیر وارد شوید.");
    closeAuth();adminModal.classList.add("show");await loadAdminProducts();await loadAdminOrders();return;
   }
   setAuthMessage("ورود موفق بود.");
   setTimeout(closeAuth,600);
  }
 }catch(err){setAuthMessage(err.message||"عملیات انجام نشد.")}
 finally{btn.disabled=false}
});
document.getElementById("logoutBtn").onclick=async()=>{await db.auth.signOut();currentUser=null;isAdmin=false;updateAuthUI();setAuthMessage("از حساب خارج شدید.");closeAuth()};
if(db)db.auth.onAuthStateChange(()=>{setTimeout(refreshAuth,0)});
async function loadStoreProducts(){if(!db)return;const {data,error}=await db.from("products").select("id,name,category,description,price,image_url,is_active,stock").eq("is_active",true).order("created_at",{ascending:false});if(error){console.error("Supabase product load failed",error);return}if(Array.isArray(data)){products=data.map(p=>({id:p.id,name:p.name,category:p.category,desc:p.description||"",price:Number(p.price),image:p.image_url,tag:"",stock:Number(p.stock??0)}));renderProducts();renderCart()}}
async function loadAdminProducts(){if(!isAdmin)return;const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});if(error){document.getElementById("adminProductList").innerHTML='<p class="admin-error">خطا در دریافت محصولات: '+error.message+'</p>';return}document.getElementById("adminProductList").innerHTML=data?.length?data.map(p=>'<div class="admin-row"><img src="'+escapeHTML(p.image_url||"")+'" alt=""><div class="row-main"><b>'+escapeHTML(p.name)+'</b><p>'+toman(Number(p.price))+' · موجودی: '+Number(p.stock||0)+' · '+(p.is_active?"فعال":"غیرفعال")+'</p></div><button data-edit-product="'+escapeHTML(p.id)+'">ویرایش</button><button class="danger" data-delete-product="'+escapeHTML(p.id)+'">حذف</button></div>').join(""):'<p class="admin-empty">هنوز محصولی در پایگاه داده نیست.</p>'}
function escapeHTML(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

document.getElementById("closeAdmin").onclick=()=>adminModal.classList.remove("show");
document.querySelectorAll("[data-admin-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-admin-tab]").forEach(x=>x.classList.toggle("active",x===b));const p=b.dataset.adminTab==="products";document.getElementById("adminProducts").hidden=!p;document.getElementById("adminOrders").hidden=p;if(!p)loadAdminOrders()});
document.getElementById("cancelProductEdit").onclick=()=>{document.getElementById("productForm").reset();document.querySelector('#productForm [name=id]').value="";document.getElementById("productFormTitle").textContent="افزودن محصول";setAdminMessage("")};
document.getElementById("productForm").addEventListener("submit",async e=>{e.preventDefault();if(!isAdmin)return;const f=new FormData(e.currentTarget),id=f.get("id"),row={name:String(f.get("name")||"").trim(),category:f.get("category"),description:String(f.get("description")||"").trim(),price:Number(f.get("price")),image_url:f.get("image_url"),stock:Math.max(0,Math.floor(Number(f.get("stock")||0))),is_active:f.get("is_active")==="on"};const result=id?await db.from("products").update(row).eq("id",id):await db.from("products").insert({...row,id:crypto.randomUUID()});if(result.error){setAdminMessage("خطا: "+result.error.message);return}setAdminMessage("محصول ذخیره شد.");e.currentTarget.reset();document.querySelector('#productForm [name=id]').value="";document.getElementById("productFormTitle").textContent="افزودن محصول";await loadAdminProducts();await loadStoreProducts()});
document.getElementById("adminProductList").addEventListener("click",async e=>{const edit=e.target.closest("[data-edit-product]"),del=e.target.closest("[data-delete-product]");if(edit){const {data,error}=await db.from("products").select("*").eq("id",edit.dataset.editProduct).single();if(error){setAdminMessage(error.message);return}const f=document.getElementById("productForm");for(const k of ["id","name","category","price","image_url","stock"])f.elements[k].value=data[k]??"";f.elements.is_active.checked=!!data.is_active;f.elements.description.value=data.description||"";document.getElementById("productFormTitle").textContent="ویرایش محصول";f.scrollIntoView({behavior:"smooth"})}if(del&&confirm("این محصول حذف شود؟")){const {error}=await db.from("products").delete().eq("id",del.dataset.deleteProduct);if(error)setAdminMessage(error.message);else{await loadAdminProducts();await loadStoreProducts()}}});
async function loadAdminOrders(){if(!isAdmin)return;const el=document.getElementById("adminOrderList"),{data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(100);if(error){el.innerHTML='<p class="admin-error">خطا در دریافت سفارش‌ها: '+escapeHTML(error.message)+'</p>';return}el.innerHTML=data?.length?data.map(o=>'<article class="admin-order"><div class="admin-order-head"><b>'+escapeHTML(o.customer_name)+' · '+escapeHTML(o.phone)+'</b><span>'+new Date(o.created_at).toLocaleString("fa-IR")+'</span></div><p>آدرس: '+escapeHTML(o.address)+'<br>اقلام: '+(Array.isArray(o.items)?o.items.map(i=>escapeHTML(i.name)+" × "+i.quantity).join("، "):"")+'<br>مبلغ: '+toman(Number(o.total))+'</p><label>وضعیت <select data-order-status="'+o.id+'">'+["new","confirmed","processing","shipped","completed","cancelled"].map(s=>'<option value="'+s+'" '+(o.status===s?"selected":"")+'>'+({new:"جدید",confirmed:"تأییدشده",processing:"در حال آماده‌سازی",shipped:"ارسال‌شده",completed:"تکمیل‌شده",cancelled:"لغوشده"}[s])+'</option>').join("")+'</select></label></article>').join(""):'<p class="admin-empty">هنوز سفارشی ثبت نشده است.</p>'}
document.getElementById("adminOrderList").addEventListener("change",async e=>{const s=e.target.closest("[data-order-status]");if(!s||!isAdmin)return;const {error}=await db.from("orders").update({status:s.value}).eq("id",s.dataset.orderStatus);if(error)alert("ذخیره وضعیت ناموفق بود: "+error.message)});
refreshAuth().then(async()=>{await loadStoreProducts();if(new URLSearchParams(location.search).get("admin")==="1"){if(isAdmin){adminModal.classList.add("show");await loadAdminProducts();await loadAdminOrders()}else{openAuth();setAuthMessage(currentUser?"این حساب دسترسی مدیریت ندارد.":"برای ورود به پنل مدیریت، با حساب مدیر وارد شوید.")}}});
