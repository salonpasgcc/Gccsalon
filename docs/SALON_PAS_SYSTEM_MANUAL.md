# Salon Pas — Complete System Manual
# صالون باس — دليل النظام الكامل

**User Guide · Operations Handbook · Standard Operating Procedures**  
**دليل المستخدم · كتيب العمليات · إجراءات التشغيل القياسية**

- Production: https://gccsalon.vercel.app
- Repository: https://github.com/salonpasgcc/Gccsalon
- Salon timezone: **Asia/Dubai (UAE)**
- Interface languages: **English and Arabic** (Arabic uses right-to-left layout where supported).

> **Document purpose:** This manual explains the intended operating procedures and known workflows for Salon Pas. It is a guide for staff training and consistent daily operations. A documented rule is not proof that a feature is already automated in the live application; where implementation or role availability depends on the current release, this manual says so explicitly.
>
> **الغرض من المستند:** يشرح هذا الدليل إجراءات التشغيل وسير العمل المعروف في نظام Salon Pas. وهو مرجع لتدريب الموظفين وتوحيد العمليات اليومية. إن توثيق قاعدة تشغيلية لا يعني بالضرورة أن النظام يطبقها تلقائياً في الإصدار المباشر؛ وسيتم توضيح ذلك عند الحاجة.

---

## Contents | المحتويات

1. [System overview](#1-system-overview--نظرة-عامة-على-النظام)
2. [Sign-in and accounts](#2-sign-in-and-accounts--تسجيل-الدخول-والحسابات)
3. [Roles and permissions](#3-roles-and-permissions--الأدوار-والصلاحيات)
4. [Customer portal](#4-customer-portal--بوابة-العملاء)
5. [Booking management](#5-booking-management--إدارة-الحجوزات)
6. [Booking and payment statuses](#6-booking-and-payment-statuses--حالات-الحجز-والدفع)
7. [Staff calendar and service workflow](#7-staff-calendar-and-service-workflow--تقويم-الموظفين-وسير-الخدمة)
8. [Cashier and payment procedures](#8-cashier-and-payment-procedures--إجراءات أمين-الصندوق-والدفع)
9. [Sales and revenue](#9-sales-and-revenue--المبيعات-والإيرادات)
10. [Expenses](#10-expenses--المصروفات)
11. [Daily opening and closing](#11-daily-opening-and-closing--فتح-الصندوق-وإقفاله-يومياً)
12. [Services management](#12-services-management--إدارة-الخدمات)
13. [Staff administration](#13-staff-administration--إدارة-الموظفين)
14. [Reviews and ratings](#14-reviews-and-ratings--التقييمات-والمراجعات)
15. [Activity history](#15-activity-history--سجل-النشاط)
16. [Settings and configuration](#16-settings-and-configuration--الإعدادات-والتهيئة)
17. [Security and data handling](#17-security-and-data-handling--الأمان-والتعامل-مع-البيانات)
18. [Troubleshooting](#18-troubleshooting--استكشاف-الأخطاء-وإصلاحها)
19. [Daily standard operating procedures](#19-daily-standard-operating-procedures--إجراءات-التشغيل-اليومية)
20. [Release and documentation notes](#20-release-and-documentation-notes--ملاحظات-الإصدارات-والتوثيق)
21. [Salon photo gallery](#21-salon-photo-gallery--معرض-صور-الصالون)

---

## 1. System overview | نظرة عامة على النظام

Salon Pas is a salon operations and appointment management system for customers, staff, cashiers, managers, and owners. It brings bookings, staff scheduling, payment tracking, service management, sales, expenses, reviews, and daily cash reconciliation into one application.

Salon Pas هو نظام لإدارة عمليات الصالون والمواعيد، ويخدم العملاء والموظفين وأمناء الصندوق والمديرين والملاك. يجمع الحجوزات وجداول الموظفين وتتبع المدفوعات وإدارة الخدمات والمبيعات والمصروفات والتقييمات ومطابقة الصندوق اليومية في تطبيق واحد.

### Core areas | الأقسام الرئيسية

- **Customer Portal / بوابة العملاء:** account access, appointment booking, visit history, and eligible reviews.
- **Owner Dashboard / لوحة المالك:** booking oversight, staff and service administration, sales, expenses, daily closing, reviews, activity history, and configuration.
- **Cashier / أمين الصندوق:** daily booking lookup, payment recording, and opening-cash duties where permission is granted.
- **Staff Interface / واجهة الموظف:** own appointments and a team calendar for visibility into colleagues' bookings; other staff members' bookings are read-only.
- **Manager / المدير:** operational oversight and actions granted by the configured role permissions.

### Language and time | اللغة والوقت

- Keep all newly introduced user-facing features bilingual in English and Arabic.
- Arabic screens should use correct RTL direction where supported.
- Appointment and daily financial cutoffs use the salon timezone: **Asia/Dubai**.
- يجب أن تكون الميزات الجديدة المعروضة للمستخدم باللغتين الإنجليزية والعربية، مع دعم اتجاه RTL للعربية حيثما أمكن.
- تستخدم المواعيد وحدود العمليات المالية اليومية المنطقة الزمنية للصالون: **Asia/Dubai**.

---

## 2. Sign-in and accounts | تسجيل الدخول والحسابات

### First-time salon owner setup | إعداد المالك لأول مرة

For a fresh client installation, the salon database must contain its active salon record but no rows in `salon_members`. Open **Sign In → Team Access → New salon? Start first-time setup**. Enter the salon name in English and Arabic, country, city, contact number, timezone, currency, and the first Owner's name, mobile number, email, and password. If email confirmation is enabled, the Owner must verify the email and return to the Team Access setup page to complete registration.

The database completes the Owner claim as a single protected operation. It is allowed only for a verified signed-in account and only while the salon has no existing team membership. The first Owner receives the Owner role; the setup cannot create a second Owner. Existing salons that already have an Owner skip this wizard and continue using their normal Team Access login. Existing Owner accounts and salon data are not reset or replaced.

For each new client deployment, configure the Supabase Auth Site URL and allowed Redirect URLs to include that client's own production domain and the `/?view=team` path. Apply the repository's Supabase migrations and configure the deployment's `VITE_SALON_SLUG` before handing it to the client.

للتركيبات الجديدة للعملاء، يجب أن يحتوي سجل قاعدة البيانات على سجل الصالون النشط، وألا يحتوي جدول `salon_members` على أي عضويات. افتح **تسجيل الدخول ← دخول الفريق ← صالون جديد؟ ابدأ الإعداد لأول مرة**. أدخل اسم الصالون بالإنجليزية والعربية والدولة والمدينة ورقم الاتصال والمنطقة الزمنية والعملة، ثم بيانات المالك الأول. إذا كان تأكيد البريد الإلكتروني مفعّلاً، يجب على المالك تأكيد بريده والعودة إلى صفحة إعداد دخول الفريق لإكمال التسجيل.

تنفّذ قاعدة البيانات إنشاء المالك كعملية واحدة محمية. ولا يُسمح بها إلا لحساب مسجّل الدخول ومؤكد البريد الإلكتروني، وفقط عندما لا توجد أي عضوية فريق سابقة للصالون. يحصل الحساب الأول على دور المالك، ولا يمكن إنشاء مالك ثانٍ من خلال هذا الإعداد. أما الصالونات الحالية التي لديها مالك فتتجاوز المعالج وتستخدم تسجيل الدخول المعتاد؛ ولا تتم إعادة تعيين حسابات المالك الحالية أو بيانات الصالون.

لكل تركيب جديد، اضبط عنوان الموقع وعناوين إعادة التوجيه المسموح بها في Supabase Auth لتشمل النطاق الإنتاجي الخاص بالعميل ومسار `/?view=team`. طبّق ملفات ترحيل Supabase الموجودة في المستودع واضبط المتغير `VITE_SALON_SLUG` قبل تسليم النظام للعميل.

### Customer account | حساب العميل

1. Open the production site and choose the customer sign-in or registration flow.
2. Enter the requested account details and complete the on-screen verification steps.
3. Sign in and use the customer portal to manage personal visits and bookings.
4. Never share a password or verification code with another person.

1. افتح الموقع واختر تسجيل الدخول أو إنشاء حساب للعميل.
2. أدخل بيانات الحساب المطلوبة وأكمل خطوات التحقق الظاهرة.
3. سجّل الدخول واستخدم بوابة العملاء لمتابعة الزيارات والحجوزات الشخصية.
4. لا تشارك كلمة المرور أو رمز التحقق مع أي شخص.

### Staff account | حساب الموظف

- Staff accounts are created and administered by an authorized owner/administrator.
- A temporary password may be issued during account setup or reset. The staff member must follow the forced password-change instruction shown at first sign-in when enabled.
- A reset password must be delivered securely and never posted in a public channel.
- تُنشأ حسابات الموظفين وتُدار بواسطة المالك أو المسؤول المخوّل.
- قد تُصدر كلمة مرور مؤقتة عند إنشاء الحساب أو إعادة تعيينه. يجب على الموظف اتباع تعليمات تغيير كلمة المرور عند أول تسجيل دخول إذا كانت مفعّلة.
- يجب تسليم كلمة المرور المؤقتة بطريقة آمنة وعدم نشرها في قناة عامة.

### Password help | المساعدة بشأن كلمة المرور

Use the password-reset process presented by the application. If the reset flow reports success, follow the exact next-step message. If no reset email arrives, verify the account email and contact the system administrator; do not repeatedly create duplicate accounts.

استخدم عملية إعادة تعيين كلمة المرور التي يعرضها التطبيق. إذا ظهرت رسالة نجاح، فاتبع الخطوة التالية المحددة فيها. إذا لم تصل رسالة إعادة التعيين، فتحقق من بريد الحساب وتواصل مع مسؤول النظام، ولا تنشئ حسابات مكررة.

---

## 3. Roles and permissions | الأدوار والصلاحيات

Permissions are role-based. The actual buttons and actions visible to a user depend on the role and current application configuration. Never use another person's account to bypass a restriction.

تعتمد الصلاحيات على الدور. وتختلف الأزرار والإجراءات المتاحة حسب دور المستخدم وإعدادات التطبيق الحالية. لا تستخدم حساب شخص آخر لتجاوز القيود.

| Role / الدور | Main responsibilities / المسؤوليات الرئيسية |
|---|---|
| **Customer / العميل** | Manage own account and bookings, view own visits, submit eligible reviews. / إدارة الحساب والحجوزات الشخصية وعرض الزيارات وإرسال التقييمات المؤهلة. |
| **Staff / الموظف** | View own appointments, see team schedule in read-only mode for colleagues, and update own service progress where permitted. / عرض المواعيد الشخصية والاطلاع على جدول الفريق للقراءة فقط وتحديث تقدم الخدمة الشخصية وفق الصلاحيات. |
| **Cashier / أمين الصندوق** | View operational bookings, record actual payments, select payment method, and save opening cash where permitted. / عرض الحجوزات التشغيلية وتسجيل المدفوعات الفعلية واختيار طريقة الدفع وحفظ الرصيد الافتتاحي وفق الصلاحيات. |
| **Reception / موظف الاستقبال** | Shares Cashier's booking, payment, and opening-cash access, and additionally manages staff schedules and time off. / لديه صلاحيات أمين الصندوق في الحجوزات والمدفوعات والنقد الافتتاحي، بالإضافة إلى إدارة جداول الموظفين وإجازاتهم. |
| **Manager / المدير** | Manage daily operations and booking/service actions granted by the configured role. / إدارة العمليات اليومية وإجراءات الحجز والخدمة الممنوحة للدور. |
| **Owner / المالك** | Overall salon oversight, staff and service administration, financial review, expenses, reviews, and final daily closing. / الإشراف العام وإدارة الموظفين والخدمات ومراجعة الشؤون المالية والمصروفات والتقييمات والإقفال اليومي النهائي. |

### Owner-managed user access | إدارة صلاحيات المستخدمين بواسطة المالك

The Owner Dashboard includes **User Access & Permissions / إدارة المستخدمين والصلاحيات**. The owner can review every salon login, including the owner account, and adjust supported permissions for individual manager, reception, and cashier accounts. Role defaults apply first; a saved per-user override takes precedence. Changes are enforced by database permissions and recorded in Activity History.

تتضمن لوحة المالك قسم **إدارة المستخدمين والصلاحيات**. يمكن للمالك مراجعة جميع حسابات الدخول الخاصة بالصالون، بما في ذلك حساب المالك، وتعديل الصلاحيات المتاحة بشكل فردي لحسابات المدير والاستقبال وأمين الصندوق. تُطبّق صلاحيات الدور الافتراضية أولاً، ثم تكون الأولوية لأي تعديل محفوظ للمستخدم. تُفرض التغييرات على مستوى قاعدة البيانات وتُسجّل في سجل النشاط.

| Role / الدور | Default access / الصلاحيات الافتراضية |
|---|---|
| **Owner / المالك** | Full access. The owner is listed but locked: this screen cannot reduce, deactivate, or delete the owner account. / صلاحية كاملة. يظهر حساب المالك في القائمة لكنه مقفل؛ لا يمكن من هذه الشاشة تقليل صلاحياته أو تعطيله أو حذفه. |
| **Manager / المدير** | Bookings, payments, schedules, staff and service administration, customer records, expenses, and daily-closing review. Sales access is not enabled by default. / الحجوزات والمدفوعات والجداول وإدارة الموظفين والخدمات وسجلات العملاء والمصروفات ومراجعة الإغلاق اليومي. لا يتم تفعيل عرض المبيعات افتراضياً. |
| **Reception / الاستقبال** | View bookings, record payments, manage staff schedules and time off, and access opening cash/daily-closing information. No staff-account, service-price, or expense management by default. / عرض الحجوزات وتسجيل المدفوعات وإدارة جداول الموظفين وإجازاتهم والوصول إلى معلومات النقد الافتتاحي والإغلاق اليومي. لا تتوفر افتراضياً إدارة حسابات الموظفين أو أسعار الخدمات أو المصروفات. |
| **Cashier / أمين الصندوق** | View bookings, record payments, and access opening cash/daily-closing information. Cannot manage staff schedules or expenses by default. / عرض الحجوزات وتسجيل المدفوعات والوصول إلى معلومات النقد الافتتاحي والإغلاق اليومي. لا تتوفر افتراضياً إدارة جداول الموظفين أو المصروفات. |
| **Service Staff / موظف تقديم الخدمات** | Assignment-scoped staff portal: own bookings and read-only team-calendar visibility. Access is controlled by service assignments, not the general dashboard permission editor. / بوابة موظفين مرتبطة بالتعيينات: الحجوزات الخاصة بالموظف والاطلاع على تقويم الفريق للقراءة فقط. تُدار الصلاحيات من خلال تعيين الخدمات وليس محرر صلاحيات لوحة التحكم العامة. |

Owner-only controls remain restricted to the owner, including user-access administration, staff login-account controls, Activity History, review moderation, salon settings, and gallery management. Service staff retain assignment-scoped access and cannot be granted general salon-wide booking access through this editor.

تظل عناصر التحكم الخاصة بالمالك مقتصرة على المالك، بما في ذلك إدارة صلاحيات المستخدمين وحسابات دخول الموظفين وسجل النشاط ومراجعة التقييمات وإعدادات الصالون وإدارة المعرض. ويظل وصول موظفي تقديم الخدمات مرتبطاً بالتعيينات، ولا يمكن منحهم وصولاً عاماً إلى جميع حجوزات الصالون من خلال هذا المحرر.

**Privacy rule:** Staff team-calendar visibility is for coordination. A staff member may view colleagues' appointment information in the team calendar but must not edit another staff member's booking unless separately authorized.

**قاعدة الخصوصية:** الغرض من عرض تقويم الفريق هو التنسيق. يمكن للموظف الاطلاع على مواعيد زملائه في تقويم الفريق، لكن لا يجوز له تعديل حجوزاتهم ما لم يكن مخوّلاً بشكل منفصل.

---

## 4. Customer portal | بوابة العملاء

### Make a booking | إنشاء حجز

1. Sign in to the customer account.
2. Choose the required service.
3. Choose a preferred staff member if the booking flow offers that option.
4. Select an available date and time.
5. Review the booking details and submit.
6. Check the booking confirmation and later view the appointment under **Your Visits / My Bookings**.

1. سجّل الدخول إلى حساب العميل.
2. اختر الخدمة المطلوبة.
3. اختر الموظف المفضل إذا كان هذا الخيار متاحاً.
4. اختر تاريخاً ووقتاً متاحاً.
5. راجع تفاصيل الحجز ثم أرسله.
6. تحقق من تأكيد الحجز، ويمكنك لاحقاً عرض الموعد ضمن **زياراتك / حجوزاتي**.

### Your Visits | زياراتك

Use this area to review your own upcoming and past visits. Booking status and payment information describe different things; read both separately.

استخدم هذا القسم لمراجعة الزيارات القادمة والسابقة الخاصة بك. تصف حالة الحجز وحالة الدفع أمرين مختلفين، لذا يجب قراءتهما كلٌ على حدة.

### Reviews | التقييمات

- Eligible customers can submit a rating after a completed service when the review form is available.
- Reviews may require owner approval before public display.
- Do not submit a review for a service that was not received.
- يمكن للعملاء المؤهلين إرسال تقييم بعد اكتمال الخدمة عندما يكون نموذج التقييم متاحاً.
- قد تتطلب المراجعات موافقة المالك قبل عرضها للعامة.
- لا ترسل تقييماً لخدمة لم تحصل عليها.

---

## 5. Booking management | إدارة الحجوزات

### Booking lifecycle | دورة حياة الحجز

1. **Created / إنشاء:** booking details are submitted and availability is checked.
2. **Pending / بانتظار التأكيد:** awaiting an authorized decision, where this state is used.
3. **Confirmed / مؤكد:** the appointment is accepted and scheduled.
4. **In Progress / قيد التنفيذ:** the service has actually started.
5. **Completed / مكتمل:** the service has actually finished.
6. **Cancelled / ملغى:** the appointment was cancelled by an authorized user.
7. **No Show / لم يحضر:** the customer did not attend, when this state is available.

1. **تم الإنشاء:** تم إرسال تفاصيل الحجز والتحقق من التوفر.
2. **بانتظار التأكيد:** بانتظار قرار المستخدم المخوّل، عند استخدام هذه الحالة.
3. **مؤكد:** تم قبول الموعد وجدولته.
4. **قيد التنفيذ:** بدأت الخدمة فعلياً.
5. **مكتمل:** انتهت الخدمة فعلياً.
6. **ملغى:** ألغى مستخدم مخوّل الموعد.
7. **لم يحضر:** لم يحضر العميل، عند توفر هذه الحالة.

### Booking list procedure | إجراء قائمة الحجوزات

- Check the date, time, customer, service, assigned staff member, and booking status before taking action.
- Confirm that the correct staff member is assigned. If the booking is unassigned, follow the salon's assignment procedure rather than assuming a staff member.
- Use the booking detail view to verify the full record before changing it.
- تحقق من التاريخ والوقت والعميل والخدمة والموظف المعيّن وحالة الحجز قبل اتخاذ أي إجراء.
- تأكد من تعيين الموظف الصحيح. إذا لم يكن الحجز معيّناً، فاتبع إجراء التعيين المعتمد في الصالون ولا تفترض وجود موظف معيّن.
- استخدم صفحة تفاصيل الحجز للتحقق من السجل كاملاً قبل تغييره.

### Cancellation | الإلغاء

Only an authorized role should cancel a booking. Record the cancellation reason where the application provides a field. Cancellation must not silently erase a payment or refund record.

يجب أن يقوم بالدور المخوّل فقط بإلغاء الحجز. سجّل سبب الإلغاء إذا وفر التطبيق حقلاً لذلك. يجب ألا يؤدي الإلغاء إلى حذف سجل الدفع أو الاسترداد دون إشعار.

---

## 6. Booking and payment statuses | حالات الحجز والدفع

**Critical rule: Booking Status and Payment Status are independent fields.** A payment is not proof that a service happened, and a completed service is not proof that payment was collected.

**قاعدة أساسية: حالة الحجز وحالة الدفع حقلان مستقلان.** الدفع لا يثبت تنفيذ الخدمة، واكتمال الخدمة لا يثبت استلام المبلغ.

### Booking status | حالة الحجز

| Status | Meaning / المعنى |
|---|---|
| **Pending** | Waiting for confirmation. / بانتظار التأكيد. |
| **Confirmed** | Appointment accepted and scheduled. / تم قبول الموعد وجدولته. |
| **In Progress** | Service has started. / بدأت الخدمة. |
| **Completed** | Service has finished. / انتهت الخدمة. |
| **Cancelled** | Appointment cancelled. / تم إلغاء الموعد. |
| **No Show** | Customer did not attend. / لم يحضر العميل. |

### Payment status | حالة الدفع

| Status | Meaning / المعنى |
|---|---|
| **Unpaid** | No successful payment has been received. / لم يتم استلام دفعة ناجحة. |
| **Partially Paid** | A deposit or partial amount was received; a balance remains. / تم استلام عربون أو جزء من المبلغ وما زال هناك رصيد. |
| **Paid** | The full amount was received or successfully verified. / تم استلام المبلغ كاملاً أو التحقق منه بنجاح. |
| **Refunded** | A refund was processed and recorded. / تم تنفيذ الاسترداد وتسجيله. |

> **Implementation note:** These are the agreed operating definitions. A status should only be shown as selectable or automatic in the live application if that exact status and workflow are implemented and tested in the current release. In particular, partial-payment and refund handling must not be assumed to exist merely because they are documented here.
>
> **ملاحظة تنفيذية:** هذه هي التعريفات التشغيلية المتفق عليها. لا ينبغي إظهار حالة كخيار أو كتحديث تلقائي في التطبيق المباشر إلا إذا تم تنفيذها واختبارها في الإصدار الحالي. وعلى وجه الخصوص، لا يجوز افتراض توفر الدفع الجزئي أو الاسترداد لمجرد توثيقهما هنا.

### Automatic behavior and operating procedures | السلوك التلقائي وإجراءات التشغيل

1. **Successful online payment → Paid, not Completed.** After a successful full online payment, Payment Status becomes **Paid**. Booking Status remains **Confirmed** until the service begins. If only a deposit or partial amount was collected and partial payments are supported, use **Partially Paid**.
   **نجاح الدفع الإلكتروني ← مدفوع وليس مكتملاً.** بعد نجاح الدفع الإلكتروني الكامل، تصبح حالة الدفع **مدفوع**. وتظل حالة الحجز **مؤكد** حتى تبدأ الخدمة. إذا تم استلام عربون أو جزء من المبلغ فقط وكان الدفع الجزئي مدعوماً، فتُستخدم حالة **مدفوع جزئياً**.
2. **Service starts → In Progress.** When the staff member actually begins the service, update Booking Status to **In Progress**, if the role is permitted to do so.
   **بدء الخدمة ← قيد التنفيذ.** عند بدء الموظف الخدمة فعلياً، يتم تحديث حالة الحجز إلى **قيد التنفيذ** إذا كان الدور مخوّلاً بذلك.
3. **Service ends → Completed.** Only update Booking Status to **Completed** after the service is genuinely finished.
   **انتهاء الخدمة ← مكتمل.** لا يتم تحديث حالة الحجز إلى **مكتمل** إلا بعد انتهاء الخدمة فعلياً.
4. **Cashier selects Mark as Paid → payment only.** The action changes Payment Status only. It must not change Booking Status. Use it only after full payment has been received or verified. If a balance remains, do not mark the booking fully Paid.
   **اختيار أمين الصندوق "تسجيل كمدفوع" ← حالة الدفع فقط.** يغيّر هذا الإجراء حالة الدفع فقط ولا يغيّر حالة الحجز. لا يُستخدم إلا بعد استلام كامل المبلغ أو التحقق منه. إذا بقي رصيد مستحق، فلا تسجل الحجز كمدفوع بالكامل.
5. **Cancellation → Cancelled; preserve payment history.** Cancelling changes Booking Status to **Cancelled**. It must not delete, overwrite, or silently erase payment history. Any refund must be recorded as a separate transaction.
   **الإلغاء ← ملغى مع الاحتفاظ بسجل الدفع.** يؤدي الإلغاء إلى تغيير حالة الحجز إلى **ملغى**. ويجب عدم حذف سجل الدفع أو استبداله أو محوه دون إشعار. يجب تسجيل أي استرداد كمعاملة منفصلة.
6. **Refund → payment record only; booking remains factual.** Record the refund separately and update Payment Status to **Refunded** only when the refund is actually processed and the application supports that status. Do not automatically change Booking Status; it must continue to describe what happened to the appointment and service.
   **الاسترداد ← سجل الدفع فقط مع بقاء حالة الحجز واقعية.** سجّل الاسترداد بشكل منفصل، ولا تحدّث حالة الدفع إلى **مسترد** إلا بعد تنفيذ الاسترداد فعلياً وعندما يدعم التطبيق هذه الحالة. لا تغيّر حالة الحجز تلقائياً؛ بل يجب أن تصف ما حدث للموعد والخدمة.

### Examples | أمثلة

| Real situation / الحالة الفعلية | Booking status / حالة الحجز | Payment status / حالة الدفع |
|---|---|---|
| Paid online before appointment / دفع إلكتروني قبل الموعد | Confirmed / مؤكد | Paid / مدفوع |
| Service finished, payment still due / انتهت الخدمة والمبلغ لم يُدفع | Completed / مكتمل | Unpaid / غير مدفوع |
| Service finished, partial amount collected / انتهت الخدمة وتم تحصيل جزء من المبلغ | Completed / مكتمل | Partially Paid / مدفوع جزئياً, if supported / إذا كان مدعوماً |
| Service finished and fully paid / انتهت الخدمة ودُفع المبلغ كاملاً | Completed / مكتمل | Paid / مدفوع |
| Cancelled after payment; refund not processed yet / أُلغي بعد الدفع ولم يُنفذ الاسترداد بعد | Cancelled / ملغى | Paid / مدفوع until refund / حتى تنفيذ الاسترداد |
| Cancelled and refund processed / أُلغي وتم تنفيذ الاسترداد | Cancelled / ملغى | Refunded / مسترد, if supported / إذا كان مدعوماً |

**Never infer one status from the other.** Preserve payment, refund, and status-change audit history, including who made each change and when.

**لا تستنتج إحدى الحالتين من الأخرى.** احتفظ بسجل تدقيق للمدفوعات والمبالغ المستردة وتغييرات الحالات، بما في ذلك من أجرى كل تغيير ووقت إجرائه.

---

## 7. Staff calendar and service workflow | تقويم الموظفين وسير الخدمة

### Team calendar | تقويم الفريق

- Staff can use the calendar to review their own schedule and see team appointments for coordination.
- Timeline and list views may be available in the staff interface.
- Staff may navigate between days and review appointment times.
- Colleagues' bookings are **read-only**; a staff member must not edit another person's appointment unless separately authorized.
- يمكن للموظفين استخدام التقويم لمراجعة جدولهم والاطلاع على مواعيد الفريق لأغراض التنسيق.
- قد تتوفر طريقة عرض الخط الزمني والقائمة في واجهة الموظف.
- يمكن التنقل بين الأيام ومراجعة أوقات المواعيد.
- حجوزات الزملاء **للقراءة فقط**؛ ولا يجوز للموظف تعديل موعد زميله ما لم يكن مخوّلاً بشكل منفصل.

### Assigned staff procedure | إجراء الموظف المعيّن

1. Open the staff schedule and locate the appointment.
2. Verify the customer, service, date, and time.
3. When the service actually begins, set the booking to **In Progress** if permitted.
4. Perform the service.
5. When the service is finished, set the booking to **Completed** if permitted.
6. Notify the cashier if payment is still due.

1. افتح جدول الموظف وحدد الموعد.
2. تحقق من العميل والخدمة والتاريخ والوقت.
3. عند بدء الخدمة فعلياً، حدّث الحجز إلى **قيد التنفيذ** إذا كانت الصلاحية تسمح بذلك.
4. نفّذ الخدمة.
5. عند انتهاء الخدمة، حدّث الحجز إلى **مكتمل** إذا كانت الصلاحية تسمح بذلك.
6. أبلغ أمين الصندوق إذا كان هناك مبلغ مستحق.

Do not mark a service Completed before it is finished. Do not mark payment Paid merely because the service is finished.

لا تسجل الخدمة كمكتملة قبل انتهائها. ولا تسجل الدفع كمدفوع لمجرد انتهاء الخدمة.

---

## 8. Cashier and payment procedures | إجراءات أمين الصندوق والدفع

### Receive payment | استلام الدفع

1. Open **Today's Bookings** and locate the correct customer booking.
2. Verify the customer, service, amount, and current payment status.
3. Receive or verify the payment.
4. Select the actual payment method, such as **Cash** or **Visa / Mastercard**, as applicable.
5. Use **Mark as Paid** only when the full amount is received or verified.
6. Confirm the saved payment status and method.
7. If any amount remains due, do not represent the booking as fully paid.

1. افتح **حجوزات اليوم** وحدد حجز العميل الصحيح.
2. تحقق من العميل والخدمة والمبلغ وحالة الدفع الحالية.
3. استلم المبلغ أو تحقق من الدفع.
4. اختر طريقة الدفع الفعلية مثل **نقداً** أو **Visa / Mastercard** حسب الحالة.
5. استخدم **تسجيل كمدفوع** فقط عند استلام المبلغ كاملاً أو التحقق منه.
6. تأكد من حفظ حالة الدفع وطريقته.
7. إذا بقي أي مبلغ مستحق، فلا تسجل الحجز على أنه مدفوع بالكامل.

### Payment integrity | دقة المدفوعات

- Never mark a payment Paid based only on a customer's verbal statement or an unverified screenshot.
- Do not change a booking to Completed as part of collecting payment.
- Do not change a payment to Paid as part of completing the service.
- Do not delete or overwrite a previous payment record to hide an error. Follow the authorized correction/refund process.
- لا تسجل الدفع كمدفوع اعتماداً فقط على قول العميل أو صورة غير متحقق منها.
- لا تغيّر حالة الحجز إلى مكتمل أثناء تحصيل الدفع.
- لا تغيّر حالة الدفع إلى مدفوع أثناء إكمال الخدمة.
- لا تحذف أو تستبدل سجل دفع سابقاً لإخفاء خطأ. اتبع إجراء التصحيح أو الاسترداد المعتمد.

---

## 9. Sales and revenue | المبيعات والإيرادات

The Owner Dashboard provides sales and revenue review. Use the date range and payment breakdown available in the current interface.

توفر لوحة المالك مراجعة للمبيعات والإيرادات. استخدم نطاق التاريخ وتقسيم طرق الدفع المتاحين في الواجهة الحالية.

### Review procedure | إجراء المراجعة

1. Select the intended date or reporting period.
2. Review recorded sales and transaction totals.
3. Compare cash and card collections separately.
4. Investigate unusual totals, missing payments, duplicates, or refunds before relying on the report.
5. Compare the daily figures with the cashier records and daily closing.

1. اختر التاريخ أو الفترة المطلوبة.
2. راجع المبيعات المسجلة وإجمالي المعاملات.
3. راجع المدفوعات النقدية ومدفوعات البطاقات بشكل منفصل.
4. تحقق من الإجماليات غير المعتادة أو المدفوعات المفقودة أو المكررة أو المبالغ المستردة قبل الاعتماد على التقرير.
5. قارن أرقام اليوم بسجلات أمين الصندوق والإقفال اليومي.

A booking's service status and payment status must remain separate when reporting. A paid appointment may still be upcoming; a completed appointment may still have an unpaid balance.

يجب إبقاء حالة الخدمة وحالة الدفع منفصلتين عند إعداد التقارير. فقد يكون الموعد مدفوعاً لكنه لم يحن بعد، وقد تكون الخدمة مكتملة مع بقاء مبلغ مستحق.

---

## 10. Expenses | المصروفات

Record salon expenses with the correct category, amount, date, and payment method.

سجّل مصروفات الصالون بالفئة والمبلغ والتاريخ وطريقة الدفع الصحيحة.

### Expense procedure | إجراء تسجيل المصروف

1. Open the expense entry area available to the authorized role.
2. Enter the actual expense amount and an accurate description/category.
3. Select the real payment method: cash, card, or bank, as applicable.
4. Save the record and verify it appears in the daily totals.
5. Retain the supporting receipt or document according to salon policy.

1. افتح قسم تسجيل المصروفات المتاح للدور المخوّل.
2. أدخل مبلغ المصروف الفعلي ووصفاً أو فئة دقيقة.
3. اختر طريقة الدفع الفعلية: نقداً أو بطاقة أو بنكاً حسب الحالة.
4. احفظ السجل وتحقق من ظهوره ضمن إجماليات اليوم.
5. احتفظ بالإيصال أو المستند الداعم وفق سياسة الصالون.

**Cash vs. non-cash:** Cash expenses reduce physical drawer cash. Card/bank expenses are tracked separately and must not be subtracted from physical cash as though cash was taken from the drawer.

**النقد مقابل غير النقد:** تقلل المصروفات النقدية من النقد الفعلي في الصندوق. أما مصروفات البطاقة أو البنك فتسجل بشكل منفصل، ولا تخصم من النقد الفعلي كما لو أنها سُحبت من الصندوق.

---

## 11. Daily opening and closing | فتح الصندوق وإقفاله يومياً

All daily cutoffs use **Asia/Dubai**.

تستخدم جميع حدود العمليات اليومية المنطقة الزمنية **Asia/Dubai**.

### Morning opening cash | الرصيد الافتتاحي صباحاً

1. The Owner or Cashier counts the physical starting cash, including the change float.
2. Save the counted amount as **Opening Cash** for the correct business date.
3. Verify that the saved amount is visible before relying on it for closing.
4. The saved opening amount feeds the evening cash calculation.

1. يقوم المالك أو أمين الصندوق بعدّ النقد الفعلي في بداية اليوم، بما في ذلك مبلغ الفكة.
2. احفظ المبلغ المعدود باسم **الرصيد الافتتاحي** لتاريخ العمل الصحيح.
3. تحقق من ظهور المبلغ المحفوظ قبل الاعتماد عليه في الإقفال.
4. يدخل الرصيد الافتتاحي المحفوظ في حساب النقد المسائي.

### During the day | أثناء اليوم

- Cash collections increase the physical cash drawer.
- Card collections are tracked separately.
- Cash expenses reduce the physical cash drawer.
- Card or bank expenses are tracked separately.
- Keep payment methods accurate at the time each transaction is recorded.

- تزيد المدفوعات النقدية من رصيد الصندوق الفعلي.
- تسجل مدفوعات البطاقات بشكل منفصل.
- تقلل المصروفات النقدية من رصيد الصندوق الفعلي.
- تسجل مصروفات البطاقة أو البنك بشكل منفصل.
- يجب تسجيل طريقة الدفع الصحيحة عند إدخال كل معاملة.

### Evening closing | الإقفال المسائي

1. Select the correct closing date.
2. Review cash collected and card collected.
3. Review cash expenses and card/bank expenses.
4. Count the actual physical cash in the drawer, including the remaining float.
5. Compare actual cash with expected cash.
6. Investigate and explain any difference before confirmation.
7. The Owner reviews and confirms/locks the daily closing.

1. اختر تاريخ الإقفال الصحيح.
2. راجع المدفوعات النقدية ومدفوعات البطاقات.
3. راجع المصروفات النقدية ومصروفات البطاقة أو البنك.
4. عدّ النقد الفعلي في الصندوق، بما في ذلك مبلغ الفكة المتبقي.
5. قارن النقد الفعلي بالنقد المتوقع.
6. تحقق من أي فرق واشرحه قبل الاعتماد.
7. يراجع المالك الإقفال اليومي ثم يعتمده ويقفله.

### Expected cash formula | معادلة النقد المتوقع

`Expected Cash = Opening Cash + Cash Collected − Cash Expenses`

`النقد المتوقع = الرصيد الافتتاحي + المدفوعات النقدية − المصروفات النقدية`

Card collections and non-cash expenses are excluded from the physical cash drawer formula.

لا تدخل مدفوعات البطاقات والمصروفات غير النقدية ضمن معادلة النقد الفعلي في الصندوق.

---

## 12. Services management | إدارة الخدمات

The authorized owner/manager maintains the salon service catalogue.

يتولى المالك أو المدير المخوّل إدارة قائمة خدمات الصالون.

### Service maintenance | صيانة الخدمات

- Add a service with an accurate name, category, duration, price, and description.
- Maintain English and Arabic service text where the fields are provided.
- Edit service information when the salon changes its offering.
- Deactivate/hide a service when it should no longer be offered for new bookings; prefer deactivation over deleting a service that may be referenced by historical bookings.
- Review the customer-facing booking flow after changing visibility or price.

- أضف الخدمة باسم وفئة ومدة وسعر ووصف دقيق.
- حدّث نصوص الخدمة بالإنجليزية والعربية عند توفر الحقول.
- عدّل معلومات الخدمة عند تغيير عروض الصالون.
- عطّل أو أخفِ الخدمة عندما لا تعود متاحة للحجوزات الجديدة؛ ويفضل التعطيل بدلاً من حذف خدمة قد ترتبط بحجوزات سابقة.
- راجع خطوات الحجز الظاهرة للعميل بعد تغيير الظهور أو السعر.

---

## 13. Staff administration | إدارة الموظفين

Only authorized owner/admin users should manage staff accounts.

يجب أن تقتصر إدارة حسابات الموظفين على المالك أو المسؤول المخوّل.

### Add a staff member | إضافة موظف

1. Open the Staff management area.
2. Enter the staff member's correct display name and relevant profile details.
3. Assign the correct role and service/staff settings where available.
4. Set up the account using the approved account-creation process.
5. Deliver temporary credentials securely, if issued.
6. Ask the staff member to sign in and complete any required first-login password change.
7. Verify the staff member can access only the permitted staff interface and records.

1. افتح قسم إدارة الموظفين.
2. أدخل اسم العرض الصحيح للموظف وتفاصيل ملفه ذات الصلة.
3. عيّن الدور الصحيح وإعدادات الخدمات أو الموظف عند توفرها.
4. أنشئ الحساب باستخدام إجراء إنشاء الحساب المعتمد.
5. سلّم بيانات الدخول المؤقتة بطريقة آمنة إذا تم إصدارها.
6. اطلب من الموظف تسجيل الدخول وإكمال تغيير كلمة المرور المطلوب عند أول دخول.
7. تحقق من أن الموظف يستطيع الوصول فقط إلى الواجهة والسجلات المسموح بها.

### Edit, deactivate, reactivate | التعديل والتعطيل وإعادة التفعيل

- Edit profile details only when authorized and verify the saved result.
- Deactivate a staff account when access should be stopped temporarily or permanently according to salon policy.
- Reactivate only after owner approval.
- Before any permanent deletion, check whether historical bookings or records are linked to the staff account. Preserve historical business records.
- عدّل بيانات الملف الشخصي فقط عند وجود صلاحية، وتحقق من حفظ التغيير.
- عطّل حساب الموظف عندما يجب إيقاف الوصول مؤقتاً أو نهائياً وفق سياسة الصالون.
- لا تعِد التفعيل إلا بعد موافقة المالك.
- قبل الحذف النهائي، تحقق من ارتباط حجوزات أو سجلات تاريخية بحساب الموظف. حافظ على سجلات العمل السابقة.

---

## 14. Reviews and ratings | التقييمات والمراجعات

- Customers may submit a review for an eligible completed visit when the form is available.
- Reviews may appear in a pending queue until the owner approves or rejects them.
- Only approved reviews should appear publicly, according to the moderation settings.
- Ratings and written comments may be moderated separately if the interface supports that distinction.
- يمكن للعملاء إرسال مراجعة لزيارة مكتملة ومؤهلة عندما يكون النموذج متاحاً.
- قد تظهر المراجعات في قائمة انتظار حتى يوافق عليها المالك أو يرفضها.
- يجب ألا تظهر للعامة إلا المراجعات المعتمدة وفق إعدادات الإشراف.
- يمكن إدارة التقييمات والتعليقات النصية بشكل منفصل إذا كانت الواجهة تدعم ذلك.

### Owner review procedure | إجراء مراجعة المالك

1. Open Reviews & Ratings.
2. Review pending submissions.
3. Approve or reject according to salon policy.
4. Verify the public review list reflects the moderation decision.

1. افتح قسم التقييمات والمراجعات.
2. راجع المشاركات المعلقة.
3. وافق أو ارفض وفق سياسة الصالون.
4. تحقق من أن قائمة المراجعات العامة تعكس قرار الإشراف.

---

## 15. Activity history | سجل النشاط

Activity History is an operational audit view. Use it to understand recorded changes and help investigate unexpected activity.

سجل النشاط هو عرض تدقيقي للعمليات. استخدمه لفهم التغييرات المسجلة والمساعدة في التحقيق في الأنشطة غير المتوقعة.

- Review the event description, actor, and timestamp where displayed.
- Use the history to investigate changes to staff, services, bookings, or other tracked records.
- An audit entry is not a substitute for checking the underlying record.
- راجع وصف الحدث والمستخدم ووقت التنفيذ حيثما تظهر.
- استخدم السجل للتحقق من التغييرات المتعلقة بالموظفين أو الخدمات أو الحجوزات أو السجلات الأخرى المتتبعة.
- لا يغني سجل التدقيق عن مراجعة السجل الأصلي.

---

## 16. Settings and configuration | الإعدادات والتهيئة

Settings should be changed only by an authorized owner/admin. Available settings may vary by release.

يجب ألا يغيّر الإعدادات إلا المالك أو المسؤول المخوّل. وقد تختلف الإعدادات المتاحة حسب الإصدار.

### Safe configuration procedure | إجراء التهيئة الآمن

1. Open Settings using an authorized account.
2. Read the current value before changing it.
3. Change only the intended setting.
4. Save and verify the result in the relevant part of the application.
5. Check both English and Arabic presentation for user-facing changes.
6. Do not paste secret keys, passwords, or private credentials into ordinary settings fields or GitHub documentation.

1. افتح الإعدادات باستخدام حساب مخوّل.
2. اقرأ القيمة الحالية قبل تغييرها.
3. غيّر الإعداد المطلوب فقط.
4. احفظ التغيير وتحقق من نتيجته في القسم المعني من التطبيق.
5. تحقق من العرض باللغتين الإنجليزية والعربية للتغييرات الظاهرة للمستخدم.
6. لا تلصق المفاتيح السرية أو كلمات المرور أو بيانات الاعتماد الخاصة في حقول الإعدادات العادية أو وثائق GitHub.

---

## 17. Security and data handling | الأمان والتعامل مع البيانات

- Use individual accounts; do not share logins.
- Use strong, unique passwords and change temporary passwords when prompted.
- Give each person only the role access required for their work.
- Do not expose customer information to people who do not need it.
- Do not store secrets, service-role keys, database passwords, or private tokens in GitHub source files or this manual.
- Report suspicious account activity or unexpected data changes to the owner/administrator.
- استخدم حساباً فردياً لكل مستخدم ولا تشارك بيانات الدخول.
- استخدم كلمات مرور قوية وفريدة وغيّر كلمات المرور المؤقتة عند طلب ذلك.
- امنح كل شخص الصلاحيات اللازمة لعمله فقط.
- لا تكشف بيانات العملاء لمن لا يحتاج إليها.
- لا تحفظ الأسرار أو مفاتيح service-role أو كلمات مرور قاعدة البيانات أو الرموز الخاصة في ملفات GitHub أو هذا الدليل.
- أبلغ المالك أو المسؤول عن أي نشاط مشبوه أو تغييرات غير متوقعة في البيانات.

---

## 18. Troubleshooting | استكشاف الأخطاء وإصلاحها

| Symptom / المشكلة | Recommended check / الإجراء المقترح |
|---|---|
| Cannot sign in / تعذر تسجيل الدخول | Verify the correct account and password; use the approved reset flow. / تحقق من الحساب وكلمة المرور واستخدم إعادة التعيين المعتمدة. |
| Staff sees limited bookings / ظهور حجوزات محدودة للموظف | Confirm whether the view is the staff member's own schedule or the read-only team calendar; verify role access. / تحقق مما إذا كان العرض للجدول الشخصي أو تقويم الفريق للقراءة فقط، وراجع الصلاحيات. |
| Booking shows no assigned staff / لا يظهر موظف معيّن | Open booking details and verify the assigned staff record; escalate to the owner/admin if the display conflicts with the saved assignment. / افتح تفاصيل الحجز وتحقق من سجل الموظف المعيّن؛ وصعّد الأمر للمالك أو المسؤول إذا اختلف العرض عن التعيين المحفوظ. |
| Payment does not appear saved / لم يظهر حفظ الدفع | Recheck payment status and method; verify the transaction before retrying to avoid duplicates. / راجع حالة الدفع وطريقته وتحقق من المعاملة قبل إعادة المحاولة لتجنب التكرار. |
| Booking is paid but not completed / الحجز مدفوع لكنه غير مكتمل | This may be correct: payment and service completion are separate. Check whether the service has actually happened. / قد يكون ذلك صحيحاً؛ فالدفع واكتمال الخدمة منفصلان. تحقق مما إذا كانت الخدمة قد نُفذت فعلياً. |
| Service completed but unpaid / الخدمة مكتملة وغير مدفوعة | This may be correct if the customer still owes money. Cashier should collect and record the payment. / قد يكون ذلك صحيحاً إذا كان العميل لا يزال مديناً بالمبلغ. على أمين الصندوق تحصيل الدفع وتسجيله. |
| Daily cash does not match / النقد اليومي غير مطابق | Recount physical cash; check opening cash, cash collections, cash expenses, and transaction dates/timezone. / أعد عدّ النقد الفعلي وراجع الرصيد الافتتاحي والمدفوعات النقدية والمصروفات النقدية وتواريخ المعاملات والمنطقة الزمنية. |
| Review is not public / المراجعة غير ظاهرة للعامة | Check whether it is still pending approval or was rejected. / تحقق مما إذا كانت لا تزال بانتظار الموافقة أو تم رفضها. |

If a problem persists, capture the relevant screen without exposing passwords, payment-card data, or private customer information, then report it to the owner/administrator with the date, time, affected booking reference, and steps already attempted.

إذا استمرت المشكلة، التقط صورة للشاشة ذات الصلة دون إظهار كلمات المرور أو بيانات البطاقة أو معلومات العملاء الخاصة، ثم أبلغ المالك أو المسؤول بالتاريخ والوقت ومرجع الحجز المتأثر والخطوات التي جربتها.

---

## 19. Daily standard operating procedures | إجراءات التشغيل اليومية

### Opening checklist | قائمة بداية اليوم

- [ ] Owner or Cashier counts and saves Opening Cash. / يقوم المالك أو أمين الصندوق بعدّ الرصيد الافتتاحي وحفظه.
- [ ] Review today's bookings, assigned staff, and appointment times. / مراجعة حجوزات اليوم والموظفين المعيّنين وأوقات المواعيد.
- [ ] Confirm staff can access their correct accounts and schedules. / التأكد من قدرة الموظفين على الوصول إلى حساباتهم وجداولهم الصحيحة.
- [ ] Check that services and booking availability are accurate. / التحقق من دقة الخدمات وتوفر المواعيد.

### During-service checklist | قائمة أثناء تقديم الخدمة

- [ ] Check the customer's booking before starting. / التحقق من حجز العميل قبل البدء.
- [ ] Update to In Progress when the service actually starts, if permitted. / تحديث الحالة إلى قيد التنفيذ عند بدء الخدمة فعلياً إذا كان ذلك مسموحاً.
- [ ] Update to Completed only after the service ends. / تحديث الحالة إلى مكتمل بعد انتهاء الخدمة فقط.
- [ ] Cashier records payment only after it is received or verified. / يسجل أمين الصندوق الدفع بعد استلامه أو التحقق منه فقط.
- [ ] Keep booking status and payment status independent. / إبقاء حالة الحجز وحالة الدفع مستقلتين.

### Closing checklist | قائمة نهاية اليوم

- [ ] Review all bookings and their final service statuses. / مراجعة جميع الحجوزات وحالات الخدمة النهائية.
- [ ] Review paid and unpaid bookings; investigate any outstanding balance. / مراجعة الحجوزات المدفوعة وغير المدفوعة والتحقق من أي رصيد مستحق.
- [ ] Review cash and card collections separately. / مراجعة المدفوعات النقدية ومدفوعات البطاقات بشكل منفصل.
- [ ] Review cash and non-cash expenses separately. / مراجعة المصروفات النقدية وغير النقدية بشكل منفصل.
- [ ] Count actual cash and compare with expected cash. / عدّ النقد الفعلي ومقارنته بالنقد المتوقع.
- [ ] Resolve or document discrepancies. / معالجة الفروقات أو توثيقها.
- [ ] Owner reviews and confirms the daily closing. / يراجع المالك الإقفال اليومي ويعتمده.

---

## 20. Release and documentation notes | ملاحظات الإصدارات والتوثيق

- This manual describes the agreed operating model and the workflows known for Salon Pas.
- Application behavior can change between releases. Confirm a feature in the current production release before training staff to rely on it.
- A documented recommendation, especially for partial payments, refunds, or automatic status transitions, must not be described as live functionality until it has been implemented and tested.
- Keep this manual and the repository README updated whenever a workflow, role permission, or user-facing feature changes.
- All new user-facing interface text and relevant user instructions should remain bilingual in English and Arabic.

- يصف هذا الدليل نموذج التشغيل المتفق عليه وسير العمل المعروف في Salon Pas.
- قد يتغير سلوك التطبيق بين الإصدارات. تحقق من الميزة في إصدار الإنتاج الحالي قبل تدريب الموظفين على الاعتماد عليها.
- لا يجوز وصف التوصية الموثقة، وخاصة الدفع الجزئي أو الاسترداد أو الانتقالات التلقائية للحالات، بأنها وظيفة مباشرة قبل تنفيذها واختبارها.
- حافظ على تحديث هذا الدليل وملف README في المستودع عند تغيير سير العمل أو صلاحيات الأدوار أو الميزات الظاهرة للمستخدم.
- يجب أن تظل جميع النصوص الجديدة في واجهة المستخدم والتعليمات ذات الصلة باللغتين الإنجليزية والعربية.

**Related procedure:** [Booking and Daily Operations Workflow](BOOKING_AND_DAILY_OPERATIONS_WORKFLOW.md)  
**الإجراء المرتبط:** [سير عمل الحجوزات والعمليات اليومية](BOOKING_AND_DAILY_OPERATIONS_WORKFLOW.md)


---

## 21. Salon photo gallery | معرض صور الصالون

### Owner workflow | إجراءات المالك

1. Sign in using the salon owner account.
2. Open **Owner Dashboard → Salon Gallery**.
3. Choose **Add Gallery Photo** and select a JPG, PNG, or WebP image up to 5 MB.
4. Choose a category:
   - **Interior** — reception, styling stations, treatment rooms, and facilities.
   - **Our Work** — finished hair, nail, facial, and spa results. Obtain customer permission before publishing identifiable customer photos.
   - **Our Team** — team and specialist portraits.
   - **Ambience** — atmosphere, details, and salon experience.
5. Add an English title/caption and, where possible, the Arabic title/caption.
6. Select **Upload Photo**. The image is stored in this salon's own Supabase Storage project.
7. Use the ordering arrows to move a photo. Use the visibility control to hide or show it on the public website. Use Delete to permanently remove the gallery record and its stored image.

Only the salon owner can manage the gallery. Public visitors can view active photos only. Hidden photos remain available in Owner Dashboard but are not shown publicly. The customer website displays the gallery between the hero introduction and the service catalogue. Selecting an image opens a larger lightbox view.

### سير عمل المالك | Owner workflow

1. سجّل الدخول باستخدام حساب مالك الصالون.
2. افتح **لوحة المالك ← معرض الصالون**.
3. اختر **إضافة صورة إلى المعرض** وحدد صورة JPG أو PNG أو WebP بحجم لا يتجاوز 5 ميجابايت.
4. اختر الفئة المناسبة:
   - **التصميم الداخلي** — الاستقبال ومحطات تصفيف الشعر وغرف العلاج والمرافق.
   - **أعمالنا** — نتائج الشعر والأظافر والعناية بالبشرة والسبا. احصل على موافقة العميل قبل نشر الصور التي تكشف هويته.
   - **فريقنا** — صور أعضاء الفريق والأخصائيين.
   - **الأجواء** — أجواء الصالون والتفاصيل وتجربة الزيارة.
5. أضف عنواناً ووصفاً بالإنجليزية، وأضف النص العربي متى أمكن.
6. اختر **رفع الصورة**. تُحفظ الصورة في مساحة التخزين الخاصة بمشروع Supabase لهذا الصالون.
7. استخدم أسهم الترتيب لنقل الصورة. استخدم خيار الظهور لإخفائها أو عرضها على الموقع العام. يؤدي خيار الحذف إلى حذف سجل الصورة والملف المخزن نهائياً.

يقتصر التحكم في المعرض على مالك الصالون. ويمكن للزوار مشاهدة الصور النشطة فقط. تبقى الصور المخفية متاحة في لوحة المالك ولا تظهر للعامة. يظهر المعرض في موقع العملاء بين قسم المقدمة وقائمة الخدمات. وعند اختيار صورة، تُفتح بحجم أكبر.

### Data isolation and image handling | عزل البيانات والتعامل مع الصور

Every client deployment uses its own GitHub repository, Vercel project, Supabase project, and storage. Gallery records are scoped to the salon ID, and the gallery table uses row-level security: public visitors can read active records, while only the salon owner role can create, update, or delete gallery records. Do not upload confidential documents, payment card data, or images without the necessary rights and consent.

يستخدم كل عميل مستودع GitHub ومشروع Vercel ومشروع Supabase ومساحة تخزين مستقلة. ترتبط سجلات المعرض بمعرّف الصالون، ويُطبّق أمان مستوى الصفوف على الجدول: يمكن للزوار قراءة السجلات النشطة، بينما يقتصر إنشاء السجلات وتعديلها وحذفها على مالك الصالون. لا ترفع مستندات سرية أو بيانات بطاقات الدفع أو صوراً دون امتلاك الحقوق والموافقات اللازمة.
