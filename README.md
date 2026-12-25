# Salon Pas
# صالون باس

**Complete System Manual · دليل النظام الكامل**

Salon Pas is a salon booking and operations management application for customers, cashiers, staff, managers, and owners.
Salon Pas هو تطبيق لإدارة حجوزات الصالون وعملياته، ويخدم العملاء وأمناء الصندوق والموظفين والمديرين والملاك.

- **Production:** https://gccsalon.vercel.app
- **Repository:** https://github.com/salonpasgcc/Gccsalon
- **Main documentation:** [Salon Pas Complete System Manual](docs/SALON_PAS_SYSTEM_MANUAL.md)
- **الوثائق الرئيسية:** [دليل Salon Pas الكامل](docs/SALON_PAS_SYSTEM_MANUAL.md)

## About the system | نبذة عن النظام

Salon Pas brings customer appointments, staff scheduling, payment tracking, service management, sales, expenses, reviews, and daily cash reconciliation into one system.
يجمع Salon Pas حجوزات العملاء وجداول الموظفين وتتبع المدفوعات وإدارة الخدمات والمبيعات والمصروفات والتقييمات ومطابقة الصندوق اليومية في نظام واحد.

The interface supports English and Arabic, with right-to-left presentation for Arabic where supported. The salon's operating timezone is **Asia/Dubai**.
تدعم الواجهة اللغتين الإنجليزية والعربية، مع العرض من اليمين إلى اليسار للعربية حيثما أمكن. والمنطقة الزمنية المعتمدة للصالون هي **Asia/Dubai**.

## Documentation | الوثائق

- **[Complete System Manual](docs/SALON_PAS_SYSTEM_MANUAL.md)** — user guide, roles, customer portal, bookings, payment and service statuses, staff calendar, cashier procedures, sales, expenses, daily closing, administration, security, troubleshooting, and daily checklists.
- **[Booking and Daily Operations Workflow](docs/BOOKING_AND_DAILY_OPERATIONS_WORKFLOW.md)** — detailed bilingual booking, payment, staff, and cash-reconciliation procedures.
- **[دليل النظام الكامل](docs/SALON_PAS_SYSTEM_MANUAL.md)** — دليل المستخدم والأدوار وبوابة العملاء والحجوزات وحالات الدفع والخدمة وتقويم الموظفين وإجراءات أمين الصندوق والمبيعات والمصروفات والإقفال اليومي والإدارة والأمان وحل المشكلات وقوائم العمل اليومية.
- **[سير عمل الحجوزات والعمليات اليومية](docs/BOOKING_AND_DAILY_OPERATIONS_WORKFLOW.md)** — إجراءات تفصيلية باللغتين للحجوزات والدفع والموظفين ومطابقة النقد.

## First-time Owner setup | إعداد المالك لأول مرة

For a fresh salon deployment, open **Sign In → Team Access → New salon? Start first-time setup**. The wizard collects the salon profile and creates the first verified Owner account. The database allows this claim only while the salon has no team memberships; a second Owner cannot be registered. Existing deployments with an Owner skip the wizard and keep their current accounts unchanged. Configure each client's Supabase Auth redirect allowlist for its own production domain and apply all Supabase migrations before handover.

في النشر الجديد للصالون، افتح **تسجيل الدخول ← دخول الفريق ← صالون جديد؟ ابدأ الإعداد لأول مرة**. يجمع المعالج بيانات الصالون وينشئ أول حساب مالك موثّق. تسمح قاعدة البيانات بهذا الإجراء فقط عندما لا توجد عضويات فريق للصالون، ولا يمكن تسجيل مالك ثانٍ. تتجاوز التركيبات الحالية التي لديها مالك هذا المعالج وتحتفظ بحساباتها كما هي. اضبط قائمة إعادة التوجيه في Supabase Auth على النطاق الإنتاجي الخاص بكل عميل وطبّق جميع ملفات الترحيل قبل التسليم.

## Salon photo showcase | معرض صور الصالون

Each dedicated salon deployment has its own gallery stored in that salon's Supabase project. Owners manage photos from **Owner Dashboard → Salon Gallery**. Upload JPG, PNG, or WebP images up to 5 MB, choose Interior, Our Work, Our Team, or Ambience, and add English and Arabic titles and captions. Owners can reorder photos, hide or show them, and permanently delete them. Only active photos appear in the public customer website; customers can open an image in a larger lightbox view.

يحتوي كل نشر مستقل للصالون على معرض صور خاص به محفوظ في مشروع Supabase الخاص بذلك الصالون. يدير المالك الصور من **لوحة المالك ← معرض الصالون**. يمكن رفع صور JPG أو PNG أو WebP بحجم يصل إلى 5 ميجابايت، واختيار فئة التصميم الداخلي أو أعمالنا أو فريقنا أو الأجواء، وإضافة عناوين وأوصاف باللغتين الإنجليزية والعربية. ويمكن للمالك إعادة ترتيب الصور أو إخفاءها أو إظهارها أو حذفها نهائياً. تظهر الصور النشطة فقط على موقع العملاء، ويمكن للعملاء فتح الصورة بحجم أكبر.

## Important operating principle | مبدأ تشغيلي مهم

**Booking Status and Payment Status are separate.** A successful payment does not mean the service is completed. A completed service does not mean payment has been received. Always record the real event and preserve payment history.
**حالة الحجز وحالة الدفع منفصلتان.** نجاح الدفع لا يعني اكتمال الخدمة، واكتمال الخدمة لا يعني استلام المبلغ. سجّل الحدث الفعلي دائماً واحتفظ بسجل المدفوعات.

## Development | التطوير

The application uses React, TypeScript, Vite, Supabase, Tailwind CSS, and Lucide icons.

يستخدم التطبيق React وTypeScript وVite وSupabase وTailwind CSS وأيقونات Lucide.

```bash
npm install
npm run dev
npm run build
```

Configure the required public Supabase environment variables using the names referenced by the source code. Never commit service-role keys, database passwords, private tokens, or other secrets.
قم بإعداد متغيرات بيئة Supabase العامة المطلوبة باستخدام الأسماء المشار إليها في الشفرة. لا ترفع مفاتيح service-role أو كلمات مرور قاعدة البيانات أو الرموز الخاصة أو أي أسرار أخرى إلى المستودع.
