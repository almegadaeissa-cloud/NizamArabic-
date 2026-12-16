/* Nizam Arabic — client app.
   Add your Firebase web config in firebase-config.js (never add service-account keys here). */
const FIREBASE_CONFIG = window.NIZAM_FIREBASE_CONFIG || null;
let auth = null, db = null, currentUser = null, isAdmin = false, deferredInstallPrompt = null;

const $ = (id) => document.getElementById(id);
const toast = (message) => {
  const el = $("toast"); el.textContent = message; el.classList.remove("hidden");
  clearTimeout(window.__nizamToastTimer);
  window.__nizamToastTimer = setTimeout(() => el.classList.add("hidden"), 3000);
};
const safeUrl = (value) => {
  try { const u = new URL(value); return ["https:","http:"].includes(u.protocol) ? u.href : null; }
  catch { return null; }
};
const escapeHtml = (value="") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function navigate(section) {
  document.querySelectorAll(".section").forEach(s => s.classList.toggle("active", s.id === section));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.target === section));
  if (section === "admin" && !isAdmin) { toast("هذه الصفحة متاحة للمدير المعتمد فقط."); navigate("home"); return; }
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll("[data-target]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.target)));
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.go)));

function openDrive(id) {
  const url = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(id)}#grid`;
  $("driveFrame").src = url;
  $("driveFrameWrap").classList.remove("hidden");
  $("driveExternal").href = `https://drive.google.com/drive/folders/${encodeURIComponent(id)}`;
  $("driveExternal").classList.remove("hidden");
  navigate("drive");
}
document.querySelectorAll("[data-drive]").forEach(b => b.addEventListener("click", () => openDrive(b.dataset.drive)));

$("loginOpen").addEventListener("click", () => $("authModal").classList.add("open"));
$("authClose").addEventListener("click", () => $("authModal").classList.remove("open"));
$("viewerClose").addEventListener("click", () => { $("viewer").classList.remove("open"); $("viewerFrame").src = "about:blank"; });

function setAccount(user, admin=false) {
  currentUser = user; isAdmin = admin;
  $("loginOpen").textContent = user ? (admin ? "👑 المدير" : "👤 حسابي") : "👤 دخول";
  document.querySelectorAll(".admin-only").forEach(el => el.classList.toggle("hidden", !admin));
  $("accountStatus").textContent = user ? `تم تسجيل الدخول: ${user.email || user.uid}${admin ? " — مدير معتمد" : " — عميل"}` : "لم يتم تسجيل الدخول.";
  $("connectionState").textContent = db ? "متصل بالخدمة" : "وضع المعاينة";
  if (admin) {
    if (!$("adminNav")) {
      const nav = document.querySelector(".bottom-nav");
      const b = document.createElement("button"); b.id="adminNav"; b.className="nav-btn"; b.innerHTML="<span>👑</span>الإدارة";
      b.addEventListener("click",()=>navigate("admin")); nav.appendChild(b);
    }
  } else $("adminNav")?.remove();
}

function showAuthMessage(message) { $("authMessage").textContent = message; }
async function refreshRole(user) {
  const token = await user.getIdTokenResult(true);
  setAccount(user, token.claims.admin === true);
}
async function initFirebase() {
  if (!FIREBASE_CONFIG || !FIREBASE_CONFIG.apiKey || FIREBASE_CONFIG.apiKey.includes("PASTE")) {
    setAccount(null,false); return;
  }
  try {
    firebase.initializeApp(FIREBASE_CONFIG);
    auth = firebase.auth(); db = firebase.firestore();
    $("connectionState").textContent = "Firebase جاهز";
    auth.onAuthStateChanged(async user => {
      if (!user) { setAccount(null,false); return; }
      try { await refreshRole(user); } catch(e) { setAccount(user,false); }
    });
    await loadPublicCollections();
  } catch (e) {
    console.error(e); toast("تعذر الاتصال بـ Firebase. راجع إعدادات المشروع.");
    setAccount(null,false);
  }
}
async function loadPublicCollections() {
  if (!db) return;
  try {
    const docs = await db.collection("documents").orderBy("createdAt","desc").limit(50).get();
    renderItems("documentsList", docs.docs.map(d=>({id:d.id,...d.data()})), "لا توجد مستندات منشورة.");
    const sources = await db.collection("sources").orderBy("createdAt","desc").limit(50).get();
    renderItems("sourcesList", sources.docs.map(d=>({id:d.id,...d.data()})), "لا توجد مصادر منشورة.");
  } catch (e) {
    console.warn("Public collection read unavailable",e);
  }
}
function renderItems(containerId, items, emptyText) {
  const container = $(containerId);
  if (!items.length) { container.innerHTML = `<div class="notice">${escapeHtml(emptyText)}</div>`; return; }
  container.innerHTML = items.map(item => {
    const url = safeUrl(item.url || "");
    const title = escapeHtml(item.title || "عنصر بدون عنوان");
    const type = escapeHtml(item.type || item.description || "");
    return `<div class="item"><div><strong>${title}</strong><small>${type}</small></div>${url ? `<a class="btn secondary" href="${url}" target="_blank" rel="noopener">فتح الرابط ↗</a>` : ""}</div>`;
  }).join("");
}

$("signIn").addEventListener("click", async () => {
  if (!auth) return showAuthMessage("هذه نسخة معاينة. أضف إعدادات Firebase أولاً.");
  const email=$("authEmail").value.trim(), password=$("authPassword").value;
  if (!email || !password) return showAuthMessage("أدخل البريد الإلكتروني وكلمة المرور.");
  try { await auth.signInWithEmailAndPassword(email,password); showAuthMessage("تم تسجيل الدخول."); $("authModal").classList.remove("open"); }
  catch(e) { showAuthMessage("تعذر تسجيل الدخول: "+e.message); }
});
$("signUp").addEventListener("click", async () => {
  if (!auth || !db) return showAuthMessage("إنشاء الحساب متاح بعد إعداد Firebase.");
  const email=$("authEmail").value.trim(), password=$("authPassword").value;
  if (!email || password.length < 8) return showAuthMessage("أدخل بريداً صحيحاً وكلمة مرور من 8 أحرف على الأقل.");
  try {
    const result=await auth.createUserWithEmailAndPassword(email,password);
    await db.collection("users").doc(result.user.uid).set({email,role:"client",createdAt:firebase.firestore.FieldValue.serverTimestamp()});
    showAuthMessage("تم إنشاء حساب العميل. يمكنك الدخول الآن.");
  } catch(e) { showAuthMessage("تعذر إنشاء الحساب: "+e.message); }
});
$("signOut").addEventListener("click", async () => {
  if (!auth) return showAuthMessage("لا يوجد حساب متصل في وضع المعاينة.");
  await auth.signOut(); showAuthMessage("تم تسجيل الخروج.");
});
$("addDocument").addEventListener("click", async () => {
  if (!db || !isAdmin) return toast("يلزم إعداد Firebase وتسجيل الدخول بصفة مدير.");
  const title=$("docTitle").value.trim(), type=$("docType").value, url=safeUrl($("docUrl").value.trim());
  if (!title || !url) return toast("أدخل عنواناً ورابط HTTPS أو HTTP صالحاً.");
  try {
    await db.collection("documents").add({title,type,url,createdAt:firebase.firestore.FieldValue.serverTimestamp(),createdBy:currentUser.uid});
    $("docTitle").value=""; $("docUrl").value=""; await loadPublicCollections(); toast("تم حفظ المستند.");
  } catch(e) { toast("فشل الحفظ: تحقق من قواعد Firestore."); }
});
$("addSource").addEventListener("click", async () => {
  if (!db || !isAdmin) return toast("يلزم إعداد Firebase وتسجيل الدخول بصفة مدير.");
  const title=$("sourceTitle").value.trim(), url=safeUrl($("sourceUrl").value.trim()), description=$("sourceDescription").value.trim();
  if (!title || !url) return toast("أدخل اسم المصدر ورابطاً صالحاً.");
  try {
    await db.collection("sources").add({title,url,description,createdAt:firebase.firestore.FieldValue.serverTimestamp(),createdBy:currentUser.uid});
    $("sourceTitle").value=""; $("sourceUrl").value=""; $("sourceDescription").value="";
    await loadPublicCollections(); toast("تمت إضافة المصدر.");
  } catch(e) { toast("فشل الحفظ: تحقق من قواعد Firestore."); }
});
$("sendWhatsApp").addEventListener("click", () => {
  const name=$("contactName").value.trim(), message=$("contactMessage").value.trim();
  if (!name || !message) return toast("اكتب اسمك ورسالتك أولاً.");
  const text=encodeURIComponent(`مرحباً، أنا ${name}\n${message}`);
  window.open(`https://wa.me/967739814500?text=${text}`,"_blank","noopener");
});

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault(); deferredInstallPrompt=e; $("installBtn").classList.add("green"); $("installBtn").textContent="📲 تثبيت التطبيق";
});
$("installBtn").addEventListener("click", async () => {
  if (!deferredInstallPrompt) { toast("من قائمة Chrome اختر: تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية."); return; }
  deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice; deferredInstallPrompt=null;
});
if ("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));
$("year").textContent = new Date().getFullYear();
initFirebase();
