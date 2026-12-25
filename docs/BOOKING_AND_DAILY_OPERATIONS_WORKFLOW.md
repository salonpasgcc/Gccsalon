# Salon Pas — Booking & Daily Operations Workflow
# صالون باس — سير عمل الحجوزات والعمليات اليومية

This document describes the expected end-to-end workflow for customers, cashiers, staff, managers, and the owner.
يوضح هذا المستند سير العمل الكامل المتوقع للعملاء وأمين الصندوق والموظفين والمدير والمالك.

## 1. Customer journey | رحلة العميل

1. **Continue as Guest or Sign in — المتابعة كضيف أو تسجيل الدخول**
   - Customers may book without creating an account. Signing in or creating an account remains optional.
   - يمكن للعملاء الحجز دون إنشاء حساب. يظل تسجيل الدخول أو إنشاء الحساب اختيارياً.

2. **Create a booking — إنشاء حجز**
   - Select a service, preferred staff member (if applicable), date, and available time. Enter a full name, mobile number, and valid email address; all three contact fields are required for every booking.
   - اختر الخدمة والموظف المفضل (إن وجد) والتاريخ والوقت المتاح. أدخل الاسم الكامل ورقم الهاتف المحمول وعنوان بريد إلكتروني صالح؛ جميع بيانات الاتصال الثلاثة إلزامية لكل حجز.
   - يختار العميل الخدمة والموظف المفضل (إن وجد) والتاريخ والوقت المتاح.

3. **Booking confirmation — تأكيد الحجز**
   - The system validates availability and saves the booking.
   - The booking appears in the salon's bookings list with the appropriate booking status.
   - يتحقق النظام من توفر الموعد ويحفظ الحجز.
   - يظهر الحجز في قائمة حجوزات الصالون بالحالة المناسبة.

4. **View the appointment — عرض الموعد**
   - Signed-in customers can review appointments in **Your Visits / My Bookings**. Guest bookings are managed by the salon team; guests do not receive account-based visit history unless they later create/sign in to an account and the booking is securely linked.
   - يمكن للعملاء المسجلين مراجعة المواعيد في صفحة **زياراتك / حجوزاتي**. يدير فريق الصالون حجوزات الضيوف؛ ولا يحصل الضيوف على سجل زيارات مرتبط بالحساب إلا بعد إنشاء حساب أو تسجيل الدخول وربط الحجز به بأمان.

5. **Visit and receive the service — الحضور واستلام الخدمة**
   - The customer arrives at the salon and the team checks the booking.
   - يحضر العميل إلى الصالون ويتحقق الفريق من تفاصيل الحجز.

6. **Review — التقييم**
   - After the service, the customer may submit a rating and review. Reviews follow the salon's approval process before public display.
   - بعد الخدمة، يمكن للعميل إرسال تقييم ومراجعة. وتخضع المراجعات لعملية موافقة الصالون قبل عرضها للعامة.

## 2. Today's Bookings — مسؤوليات حجوزات اليوم

| Action / الإجراء | Responsible role / المسؤول |
|---|---|
| Booking is created and availability is validated / إنشاء الحجز والتحقق من التوفر | System / النظام |
| Confirm or manage booking status / تأكيد الحجز أو إدارة حالته | Owner or Manager / المالك أو المدير |
| Record customer arrival / تسجيل وصول العميل | Cashier, Manager, or assigned Staff / أمين الصندوق أو المدير أو الموظف المكلّف |
| Mark payment as paid / تسجيل الدفع كمدفوع | Cashier, Manager, or Owner / أمين الصندوق أو المدير أو المالك |
| Update service to In Progress / تحديث الخدمة إلى قيد التنفيذ | Assigned Staff, Manager, or Owner / الموظف المكلّف أو المدير أو المالك |
| Mark service Completed / تسجيل اكتمال الخدمة | Assigned Staff, Manager, or Owner / الموظف المكلّف أو المدير أو المالك |
| Cancel or make exceptional booking changes / إلغاء الحجز أو إجراء تغييرات استثنائية | Owner or Manager / المالك أو المدير |

### Important status rules | قواعد مهمة للحالات

- **Booking status and payment status are separate.** A booking marked **Confirmed** is not automatically **Paid**.
- **حالة الحجز وحالة الدفع منفصلتان.** تأكيد الحجز لا يعني أنه مدفوع تلقائياً.
- **Confirmed** means the appointment is accepted and scheduled; it does not prove that payment was collected.
- تعني حالة **مؤكد** أن الموعد تم قبوله وجدولته، ولا تعني استلام المبلغ.
- **Paid** may only be set after the salon has actually received or verified the payment.
- لا يجوز تسجيل حالة **مدفوع** إلا بعد استلام المبلغ أو التحقق من الدفع فعلياً.
- Payment method must be recorded accurately, such as **Cash** or **Visa / Mastercard**.
- يجب تسجيل طريقة الدفع بدقة، مثل **نقداً** أو **Visa / Mastercard**.
- Keep an audit trail of who changed a payment or appointment status and when.
- يجب الاحتفاظ بسجل يوضح من قام بتغيير حالة الدفع أو الموعد ووقت التغيير.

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

## 3. Receptionist / cashier / salon in-charge workflow | سير عمل موظف الاستقبال / أمين الصندوق / مسؤول الصالون

The Reception and Cashier login roles can manage staff working hours and time off from **Schedule** when acting as salon in-charge. Changes are saved to the salon schedule and affect booking availability. Neither role can edit staff profiles, staff accounts, service assignments, service prices, or salon settings.

يمكن لموظف الاستقبال/أمين الصندوق إدارة ساعات عمل الموظفين وإجازاتهم من تبويب **الجدول** عند عمله مسؤولاً عن الصالون. تُحفظ التغييرات في جدول الصالون وتؤثر في توفر الحجوزات. ولا يمكن لهذا الدور تعديل ملفات الموظفين أو حساباتهم أو الخدمات المخصصة لهم أو أسعار الخدمات أو إعدادات الصالون.

## 4. Reception and cashier workflow | سير عمل الاستقبال وأمين الصندوق

Reception and Cashier have the same login permissions. Follow the same booking, payment, opening-cash, and schedule procedures regardless of which of these two roles is assigned.

لدى الاستقبال وأمين الصندوق صلاحيات دخول متطابقة. اتبع إجراءات الحجوزات والدفع والرصيد الافتتاحي والجدول نفسها أياً كان الدور المعيّن.

## 4. Cashier workflow | سير عمل أمين الصندوق

1. Sign in using the cashier account. / تسجيل الدخول باستخدام حساب أمين الصندوق.
2. Open **Today's Bookings** and check the customer's booking details. / فتح **حجوزات اليوم** والتحقق من تفاصيل حجز العميل.
3. When payment is received, choose the correct method (**Cash** or **Visa / Mastercard**) and use **Mark as Paid**. / عند استلام الدفع، اختيار الطريقة الصحيحة (**نقداً** أو **Visa / Mastercard**) ثم الضغط على **تسجيل كمدفوع**.
4. Confirm that the payment status has saved successfully. Do not mark unpaid bookings as paid. / التأكد من حفظ حالة الدفع بنجاح، وعدم تسجيل الحجوزات غير المدفوعة كمدفوعة.
5. Record the customer's arrival or coordinate with the assigned staff. / تسجيل وصول العميل أو التنسيق مع الموظف المكلّف.

## 4. Staff workflow | سير عمل الموظف

1. Sign in and review assigned appointments. / تسجيل الدخول ومراجعة المواعيد المكلّف بها.
2. Check the customer and service details. / التحقق من بيانات العميل والخدمة.
3. Update the appointment to **In Progress** when the service begins, if permitted by the role. / تحديث حالة الموعد إلى **قيد التنفيذ** عند بدء الخدمة، إذا كانت صلاحيات الدور تسمح بذلك.
4. Update the appointment to **Completed** after the service is finished. / تحديث حالة الموعد إلى **مكتمل** بعد انتهاء الخدمة.

## 5. Owner and manager workflow | سير عمل المالك والمدير

- Monitor today's bookings, pending payments, appointment statuses, and notifications.
- متابعة حجوزات اليوم والمدفوعات المعلقة وحالات المواعيد والإشعارات.
- Review sales by day, month, or selected date range, including cash and card collections.
- مراجعة المبيعات يومياً أو شهرياً أو ضمن نطاق تاريخ محدد، بما يشمل المدفوعات النقدية ومدفوعات البطاقات.
- Record and review salon expenses with their categories and payment methods.
- تسجيل ومراجعة مصروفات الصالون مع فئاتها وطرق دفعها.
- The owner is responsible for reviewing and confirming the final daily closing.
- المالك مسؤول عن مراجعة واعتماد الإقفال اليومي النهائي.

## 6. Daily cash opening and closing | فتح الصندوق وإقفاله يومياً

### Morning opening cash | رصيد افتتاح الصندوق صباحاً

1. The **Owner or Cashier** counts the physical starting cash, including the change float.
2. Save the amount as **Opening Cash** before normal daily transactions.
3. The saved opening amount is used in the evening closing calculation.

1. يقوم **المالك أو أمين الصندوق** بعدّ النقد الموجود فعلياً كبداية لليوم، بما في ذلك مبلغ الفكة.
2. يتم حفظ المبلغ باسم **الرصيد الافتتاحي** قبل بدء معاملات اليوم.
3. يستخدم المبلغ المحفوظ في حساب الإقفال المسائي.

### During the day | أثناء اليوم

- Cash collections increase the physical cash drawer.
- Card collections are recorded separately and are not added to the physical cash drawer.
- Cash expenses reduce the physical cash drawer; card or bank expenses are recorded separately.

- تزيد المدفوعات النقدية من رصيد الصندوق الفعلي.
- تسجل مدفوعات البطاقات بشكل منفصل ولا تضاف إلى النقد الموجود في الصندوق.
- تقلل المصروفات النقدية من رصيد الصندوق الفعلي، بينما تسجل مصروفات البطاقة أو البنك بشكل منفصل.

### Evening closing | الإقفال المسائي

1. Count the actual physical cash in the drawer, including the remaining change float.
2. Review cash collections, card collections, and expenses.
3. Compare actual cash with the system's expected cash.
4. The owner reviews the figures and confirms/locks the daily closing.

1. يتم عدّ النقد الفعلي في الصندوق، بما في ذلك مبلغ الفكة المتبقي.
2. تتم مراجعة المدفوعات النقدية ومدفوعات البطاقات والمصروفات.
3. تتم مقارنة النقد الفعلي بالنقد المتوقع في النظام.
4. يراجع المالك الأرقام ثم يعتمد الإقفال اليومي ويقفله.

**Expected Cash formula / معادلة النقد المتوقع**

`Opening Cash + Cash Collected − Cash Expenses`

`الرصيد الافتتاحي + المدفوعات النقدية − المصروفات النقدية`

Card collections are not part of the physical cash drawer calculation.
لا تدخل مدفوعات البطاقات ضمن حساب النقد الفعلي في الصندوق.

## 7. End-to-end summary | ملخص سير العمل الكامل

**Customer:** Sign in → Book → Booking confirmation → Visit salon → Receive service → Review  
**العميل:** تسجيل الدخول ← الحجز ← تأكيد الحجز ← زيارة الصالون ← استلام الخدمة ← التقييم

**Cashier:** Sign in → Today's Bookings → Receive payment → Select payment method → Mark as Paid  
**أمين الصندوق:** تسجيل الدخول ← حجوزات اليوم ← استلام الدفع ← اختيار طريقة الدفع ← تسجيل كمدفوع

**Staff:** Review assigned booking → Start service → Complete service  
**الموظف:** مراجعة الحجز المكلّف به ← بدء الخدمة ← إكمال الخدمة

**Owner:** Monitor operations → Review sales and expenses → Verify cash → Confirm daily closing  
**المالك:** متابعة العمليات ← مراجعة المبيعات والمصروفات ← التحقق من النقد ← اعتماد الإقفال اليومي

---
**Operational principle / مبدأ تشغيلي:** A booking is not a payment, and a payment is not proof that the service is completed. Each status must reflect the real event and be updated by an authorized role.
**مبدأ تشغيلي:** الحجز ليس عملية دفع، والدفع لا يعني اكتمال الخدمة. يجب أن تعكس كل حالة الحدث الفعلي وأن يتم تحديثها بواسطة دور مخوّل.
