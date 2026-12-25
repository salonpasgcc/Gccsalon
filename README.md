# Salon Pas
# صالون باس

A salon booking and operations management application for customers, cashiers, staff, managers, and owners.
تطبيق لإدارة حجوزات الصالون وعملياته، يخدم العملاء وأمناء الصندوق والموظفين والمديرين والملاك.

**Production site:** https://gccsalon.vercel.app  
**Repository:** https://github.com/salonpasgcc/Gccsalon

## Overview | نظرة عامة

Salon Pas brings customer appointments, payment tracking, staff workflows, sales reporting, expenses, and daily cash reconciliation into one system.
يجمع Salon Pas حجوزات العملاء وتتبع المدفوعات وسير عمل الموظفين وتقارير المبيعات والمصروفات ومطابقة الصندوق اليومية في نظام واحد.

The user interface is intended to support **English and Arabic**, including appropriate right-to-left (RTL) presentation for Arabic.
واجهة المستخدم مصممة لدعم **اللغتين الإنجليزية والعربية**، بما في ذلك العرض من اليمين إلى اليسار (RTL) للغة العربية.

## Main workflows | سير العمل الرئيسي

### Customer journey | رحلة العميل

1. Register or sign in. / التسجيل أو تسجيل الدخول.
2. Choose a service, staff member (if applicable), date, and available time. / اختيار الخدمة والموظف (إن وجد) والتاريخ والوقت المتاح.
3. Submit the booking and review its confirmation. / إرسال الحجز ومراجعة التأكيد.
4. View appointments in **Your Visits / My Bookings**. / عرض المواعيد في **زياراتك / حجوزاتي**.
5. Visit the salon and receive the service. / زيارة الصالون واستلام الخدمة.
6. Submit a rating and review after the service. / إرسال تقييم ومراجعة بعد الخدمة.

### Today's Bookings | حجوزات اليوم

| Action / الإجراء | Responsible role / المسؤول |
|---|---|
| Create booking and validate availability / إنشاء الحجز والتحقق من التوفر | System / النظام |
| Manage booking confirmation and exceptional changes / إدارة تأكيد الحجز والتغييرات الاستثنائية | Owner or Manager / المالك أو المدير |
| Record customer arrival / تسجيل وصول العميل | Cashier, Manager, or assigned Staff / أمين الصندوق أو المدير أو الموظف المكلّف |
| Mark payment as paid / تسجيل الدفع كمدفوع | Cashier, Manager, or Owner / أمين الصندوق أو المدير أو المالك |
| Update service to In Progress / تحديث الخدمة إلى قيد التنفيذ | Assigned Staff, Manager, or Owner / الموظف المكلّف أو المدير أو المالك |
| Mark service Completed / تسجيل اكتمال الخدمة | Assigned Staff, Manager, or Owner / الموظف المكلّف أو المدير أو المالك |
| Cancel booking / إلغاء الحجز | Owner or Manager / المالك أو المدير |

**Booking status and payment status are separate.** A booking marked Confirmed is not automatically Paid. Only record Paid after payment is actually received or verified.
**حالة الحجز وحالة الدفع منفصلتان.** لا يعني تأكيد الحجز أنه مدفوع تلقائياً. لا تسجل حالة مدفوع إلا بعد استلام المبلغ أو التحقق من الدفع فعلياً.

### Booking status vs. payment status | حالة الحجز مقابل حالة الدفع

These are two independent fields and must never be treated as interchangeable.

هذان حقلان مستقلان ويجب عدم التعامل معهما على أنهما شيء واحد.

**Booking status / حالة الحجز**
- **Pending** — awaiting confirmation. / بانتظار التأكيد.
- **Confirmed** — appointment accepted and scheduled. / تم قبول الموعد وجدولته.
- **In Progress** — the service has actually started. / بدأت الخدمة فعلياً.
- **Completed** — the service has actually been finished. / انتهت الخدمة فعلياً.
- **Cancelled** — the appointment was cancelled. / تم إلغاء الموعد.
- **No Show** — the customer did not attend. / لم يحضر العميل.

**Payment status / حالة الدفع**
- **Unpaid** — no successful payment has been received. / لم يتم استلام أي دفعة ناجحة.
- **Partially Paid** — a deposit or partial amount was received and a balance remains. / تم استلام عربون أو جزء من المبلغ وما زال هناك رصيد مستحق.
- **Paid** — the full amount was successfully received or verified. / تم استلام المبلغ كاملاً أو التحقق منه بنجاح.
- **Refunded** — the payment was refunded; retain the original payment and refund records. / تم رد المبلغ؛ يجب الاحتفاظ بسجلات الدفع والاسترداد الأصلية.

**Automatic behavior and operating procedures | السلوك التلقائي وإجراءات التشغيل**

1. A successful online payment changes Payment Status to **Paid** (or **Partially Paid** when only a deposit/partial amount was collected). It must **not** change Booking Status to **Completed**. The appointment remains **Confirmed** until the service begins.
   عند نجاح الدفع الإلكتروني، تتغير حالة الدفع إلى **مدفوع** (أو **مدفوع جزئياً** عند استلام عربون أو جزء من المبلغ فقط). ويجب **ألا** تتغير حالة الحجز إلى **مكتمل**. يظل الموعد **مؤكداً** حتى تبدأ الخدمة.
2. When the staff member actually starts the service, update Booking Status to **In Progress**, where permitted.
   عند بدء الموظف الخدمة فعلياً، يتم تحديث حالة الحجز إلى **قيد التنفيذ**، وفقاً للصلاحيات.
3. Only after the service is finished may the authorized staff member, manager, or owner update Booking Status to **Completed**.
   لا يجوز للموظف المخوّل أو المدير أو المالك تحديث حالة الحجز إلى **مكتمل** إلا بعد انتهاء الخدمة.
4. **Mark as Paid** updates Payment Status only. It must not change Booking Status. Use it only after the full payment is received/verified; use **Partially Paid** when a balance remains.
   يؤدي خيار **تسجيل كمدفوع** إلى تحديث حالة الدفع فقط، ولا يغير حالة الحجز. يُستخدم بعد استلام المبلغ كاملاً أو التحقق منه؛ وتُستخدم حالة **مدفوع جزئياً** عند بقاء رصيد مستحق.
5. Cancelling an appointment changes Booking Status to **Cancelled** but must not silently delete, overwrite, or erase payment history. Any refund must be recorded as a separate refund transaction.
   يؤدي إلغاء الموعد إلى تغيير حالة الحجز إلى **ملغى**، ولكن يجب عدم حذف سجل الدفع أو استبداله أو محوه دون إشعار. ويجب تسجيل أي استرداد كمعاملة استرداد منفصلة.
6. A refund changes Payment Status to **Refunded** (or records a partial refund distinctly if partial refunds are supported). It does not automatically change Booking Status; the appointment status must continue to reflect what happened to the service.
   يؤدي رد المبلغ إلى تغيير حالة الدفع إلى **مسترد** (أو تسجيل الاسترداد الجزئي بشكل منفصل إذا كان مدعوماً). ولا يغير ذلك حالة الحجز تلقائياً؛ إذ يجب أن تظل حالة الموعد معبرة عما حدث للخدمة.

**Examples / أمثلة**
- Online paid before visit: **Confirmed + Paid**. / الدفع الإلكتروني قبل الزيارة: **مؤكد + مدفوع**.
- Service finished, customer still owes money: **Completed + Unpaid** (or **Partially Paid**). / انتهت الخدمة وما زال على العميل مبلغ: **مكتمل + غير مدفوع** (أو **مدفوع جزئياً**).
- Service finished and fully paid: **Completed + Paid**. / انتهت الخدمة وتم دفع كامل المبلغ: **مكتمل + مدفوع**.
- Cancelled after payment, awaiting refund: **Cancelled + Paid** until the refund is actually processed; then record **Refunded**. / تم الإلغاء بعد الدفع مع انتظار الاسترداد: **ملغى + مدفوع** حتى تنفيذ الاسترداد فعلياً، ثم يسجل **مسترد**.

Never infer one status from the other. Preserve payment, refund, and status-change audit history, including who made each change and when.
لا تستنتج إحدى الحالتين من الأخرى. احتفظ بسجل تدقيق للمدفوعات والمبالغ المستردة وتغييرات الحالات، بما في ذلك من أجرى كل تغيير ووقت إجرائه.

### Payment workflow | سير عمل الدفع

- The cashier opens Today's Bookings and checks the appointment.
- يفتح أمين الصندوق حجوزات اليوم ويتحقق من الموعد.
- After receiving payment, the cashier selects the correct method: **Cash** or **Visa / Mastercard**.
- بعد استلام الدفع، يختار أمين الصندوق الطريقة الصحيحة: **نقداً** أو **Visa / Mastercard**.
- The cashier marks the booking as Paid and verifies that the update was saved.
- يسجل أمين الصندوق الحجز كمدفوع ويتأكد من حفظ التحديث.
- Payment updates should retain an audit trail identifying who made the change and when.
- ينبغي أن تحتفظ تحديثات الدفع بسجل يوضح من أجرى التغيير ووقت إجرائه.

### Daily cash opening and closing | فتح الصندوق وإقفاله يومياً

**Morning opening cash / الرصيد الافتتاحي صباحاً**
- Owner or Cashier counts the physical starting cash, including the change float, and saves it as Opening Cash.
- يقوم المالك أو أمين الصندوق بعدّ النقد الفعلي كبداية لليوم، بما في ذلك مبلغ الفكة، ثم يحفظه كرصد افتتاحي.
- The saved amount is used by the evening closing workflow.
- يستخدم المبلغ المحفوظ في عملية الإقفال المسائية.

**During the day / أثناء اليوم**
- Cash collections increase the physical cash drawer.
- تزيد المدفوعات النقدية من رصيد الصندوق الفعلي.
- Card collections are tracked separately and are not included in physical drawer cash.
- تسجل مدفوعات البطاقات بشكل منفصل ولا تدخل ضمن النقد الفعلي في الصندوق.
- Cash expenses reduce the physical cash drawer; non-cash expenses are tracked separately.
- تقلل المصروفات النقدية من رصيد الصندوق الفعلي، وتسجل المصروفات غير النقدية بشكل منفصل.

**Evening closing / الإقفال المسائي**
- Count actual cash, including the remaining change float.
- عدّ النقد الفعلي، بما في ذلك مبلغ الفكة المتبقي.
- Review collections and expenses, compare actual cash with expected cash, then have the owner confirm and lock the closing.
- مراجعة المدفوعات والمصروفات ومقارنة النقد الفعلي بالنقد المتوقع، ثم يقوم المالك باعتماد الإقفال وقفله.

Expected cash / النقد المتوقع:

`Opening Cash + Cash Collected - Cash Expenses`

`الرصيد الافتتاحي + المدفوعات النقدية - المصروفات النقدية`

### Owner operations | عمليات المالك

- Monitor bookings, payment status, and operational notifications. / متابعة الحجوزات وحالة الدفع والإشعارات التشغيلية.
- Review sales by day, month, or a selected date range. / مراجعة المبيعات يومياً أو شهرياً أو حسب نطاق تاريخ محدد.
- Review cash and card collections separately. / مراجعة المدفوعات النقدية ومدفوعات البطاقات بشكل منفصل.
- Record and review categorized salon expenses. / تسجيل ومراجعة مصروفات الصالون المصنفة.
- Review and confirm daily cash closing. / مراجعة واعتماد الإقفال النقدي اليومي.
- Manage staff access and role permissions. / إدارة صلاحيات الموظفين وأدوارهم.

## Roles and responsibilities | الأدوار والمسؤوليات

- **Customer / العميل:** manage own account, make bookings, view visits, and submit reviews.
- **Cashier / أمين الصندوق:** view bookings, record received payments, and save morning opening cash.
- **Staff / الموظف:** view assigned appointments and update service progress where permitted.
- **Manager / المدير:** oversee daily operations and manage permitted booking, payment, and service updates.
- **Owner / المالك:** full salon oversight, reporting, expenses, staff administration, and final daily closing.

Role permissions must be enforced by the application and database policies, not only by hiding interface controls.
يجب تطبيق صلاحيات الأدوار في التطبيق وسياسات قاعدة البيانات، وليس فقط بإخفاء عناصر الواجهة.

## Technology | التقنيات

- React
- TypeScript
- Vite
- Supabase (database and authentication client)
- Tailwind CSS
- Lucide icons

## Local development | التشغيل محلياً

### Requirements | المتطلبات

- Node.js (use a version compatible with the project's Vite version)
- npm
- Supabase project credentials configured for the application

### Install and run | التثبيت والتشغيل

```bash
npm install
npm run dev
```

### Environment variables | متغيرات البيئة

Configure the Supabase URL and public anon key using the variable names referenced by the application source. Do not commit private service-role keys, database passwords, or other secrets to the repository.
قم بإعداد عنوان Supabase ومفتاح anon العام باستخدام أسماء المتغيرات المشار إليها في مصدر التطبيق. لا ترفع مفاتيح service-role الخاصة أو كلمات مرور قاعدة البيانات أو أي أسرار أخرى إلى المستودع.

### Available scripts | أوامر المشروع

| Command / الأمر | Description / الوصف |
|---|---|
| `npm run dev` | Start local development server / تشغيل خادم التطوير المحلي |
| `npm run build` | Type-check and build for production / فحص الأنواع وإنشاء نسخة الإنتاج |
| `npm run typecheck` | Run TypeScript checks / تشغيل فحوصات TypeScript |
| `npm run lint` | Run ESLint / تشغيل ESLint |
| `npm run preview` | Preview the production build locally / معاينة نسخة الإنتاج محلياً |

## Workflow documentation | وثائق سير العمل

See [Booking and Daily Operations Workflow](docs/BOOKING_AND_DAILY_OPERATIONS_WORKFLOW.md) for the detailed bilingual process, role responsibilities, status rules, and cash reconciliation steps.
راجع [سير عمل الحجوزات والعمليات اليومية](docs/BOOKING_AND_DAILY_OPERATIONS_WORKFLOW.md) للاطلاع على التفاصيل الكاملة باللغتين، ومسؤوليات الأدوار، وقواعد الحالات، وخطوات مطابقة الصندوق.

## Important operating principles | مبادئ تشغيل مهمة

1. A confirmed booking is not automatically a paid booking. / الحجز المؤكد ليس مدفوعاً تلقائياً.
2. Record the actual payment method and only mark payment as paid after it is received or verified. / يجب تسجيل طريقة الدفع الفعلية وعدم تسجيل الدفع كمدفوع إلا بعد استلامه أو التحقق منه.
3. Card payments must not be counted as physical cash in the drawer. / لا يجوز احتساب مدفوعات البطاقات ضمن النقد الفعلي في الصندوق.
4. Daily closing should be reviewed before it is confirmed and locked. / يجب مراجعة الإقفال اليومي قبل اعتماده وقفله.
5. Keep credentials and secrets out of source control. / يجب عدم تضمين بيانات الدخول والأسرار في مستودع الشفرة.
