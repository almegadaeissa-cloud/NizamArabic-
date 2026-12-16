# NIZAM ARABIC — الحزمة الموحدة

هذه الحزمة تحتوي على نسخة ويب PWA ومصدر مشروع Android عبر Capacitor.

## محتويات الحزمة
- `www/index.html` — واجهة التطبيق العربية المتجاوبة.
- `www/app.js` — التنقل، المعاينة، تسجيل الدخول الاختياري، وإدارة روابط المستندات والمصادر.
- `www/manifest.json` و`www/sw.js` — تثبيت PWA والتخزين المؤقت.
- `www/icons/` — أيقونات التطبيق.
- `firestore.rules` — قواعد صلاحيات قاعدة البيانات.
- `capacitor.config.json` و`package.json` — إعداد مشروع Android.
- `robots.txt` و`sitemap.xml` — إعدادات محركات البحث للموقع المقصود.

## 1) معاينة PWA محلياً
يجب تشغيل الموقع عبر HTTPS أو خادم محلي، وليس بفتح ملف HTML مباشرة.
مثال باستخدام Python:
```bash
cd NizamArabic_Complete/www
python -m http.server 8080
```
ثم افتح `http://localhost:8080` على الكمبيوتر. لتثبيته على هاتف Android انشر مجلد `www` على استضافة HTTPS ثم افتح الرابط في Chrome واختر «تثبيت التطبيق».

## 2) ربط Firebase (اختياري للإدارة السحابية)
1. أنشئ مشروعاً في Firebase Console.
2. فعّل Authentication > Email/Password.
3. أنشئ Firestore Database.
4. افتح `www/firebase-config.js` وضع إعدادات Web App فقط من Firebase Console.
6. انشر قواعد الأمان:
```bash
firebase deploy --only firestore:rules
```
7. لا تضف مفاتيح Service Account إلى `www` أو إلى GitHub.

تسجيل العملاء يستخدم Firebase Authentication؛ لا يخزّن التطبيق كلمات المرور في Firestore.
صلاحية المدير لا تُمنح من واجهة التطبيق. يجب تعيين custom claim باسم `admin=true` من بيئة موثوقة باستخدام Firebase Admin SDK. يوجد نموذج في `scripts/admin-set-claim.cjs`.

## 3) بناء تطبيق Android APK
يتطلب ذلك Node.js وAndroid Studio وAndroid SDK وJDK مناسباً.
```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```
من Android Studio اختر Build > Build Bundle(s) / APK(s) > Build APK(s).
لإصدار قابل للتوزيع استخدم Generate Signed Bundle / APK وأنشئ مفتاح توقيع خاصاً واحتفظ به بأمان.

**هذه الحزمة لا تحتوي على APK موقّع جاهز**؛ إنها مصدر الويب وإعداد Android اللازمان لبنائه على جهاز تطوير.

## 4) النشر على GitHub Pages
ارفع محتويات مجلد `www` إلى جذر مستودع GitHub Pages. تأكد أن رابط النشر هو:
`https://nizam-arabic.github.io/`
ثم ارفع `robots.txt` و`sitemap.xml` إلى الجذر نفسه. أرسل خريطة الموقع إلى Google Search Console بعد التأكد من أن الموقع منشور فعلاً.

## تنبيهات
- روابط Drive الأصلية بقيت كروابط مجلدات تجريبية. راجع ملكيتها وصلاحيات مشاركتها قبل النشر.
- عرض الملف داخل iframe لا يمنع النسخ أو التصوير أو التنزيل منعاً مضموناً؛ تحكم في ذلك من صلاحيات Drive.
- لا توجد بيانات Firebase حقيقية في هذه الحزمة؛ تعمل الواجهة في وضع المعاينة حتى تضيف إعدادات مشروعك.
- استبدل الأيقونة المؤقتة بالشعار الرسمي عند توفر ملف الشعار.
