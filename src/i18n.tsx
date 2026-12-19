import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';

export type Language = 'en' | 'ar';
type I18n = { language: Language; isArabic: boolean; dir: 'ltr' | 'rtl'; setLanguage: (language: Language) => void; t: (key: string) => string };
const Context = createContext<I18n | null>(null);

const ar: Record<string, string> = {
  "Enter a staff email address before saving.": "أدخل البريد الإلكتروني للموظف قبل الحفظ.",
  "Enter a valid email address.": "أدخل عنوان بريد إلكتروني صالحاً.",
  "This staff profile is already linked to an account. Deactivate it in the Staff tab to revoke access.": "ملف الموظف مرتبط بالفعل بحساب. عطّل ملف الموظف من تبويب الموظفين لإلغاء الصلاحية.",
  "Account linked": "الحساب مرتبط",
  "Owner-only. Assign each staff member a unique email. They can create their login from Team Access, verify that email, then sign in there. Only the exact assigned email can activate access to that staff profile. Once linked, deactivate the staff profile to revoke access. Email changes do not transfer an already linked account.": "للمالك فقط. خصص بريداً إلكترونياً فريداً لكل موظف. يمكن للموظف إنشاء حسابه من صفحة دخول الفريق والتحقق من البريد ثم تسجيل الدخول. يتم تفعيل الحساب فقط باستخدام البريد المخصص لهذا الملف. بعد ربط الحساب، عطّل ملف الموظف لإلغاء الصلاحية. تغيير البريد لا ينقل الحساب المرتبط بالفعل.",

  "Unable to load your appointments.": "تعذر تحميل مواعيدك.",
  "Unable to update appointment status.": "تعذر تحديث حالة الموعد.",

  'Staff login email saved. The staff member must create a login through Team Access using this exact email and verify it before access is activated.': 'تم حفظ البريد الإلكتروني لتسجيل دخول الموظف. يجب على الموظف إنشاء حساب من صفحة دخول الفريق باستخدام هذا البريد نفسه والتحقق منه قبل تفعيل الصلاحية.',

  "Staff login access": "صلاحية دخول الموظفين",
  "Owner-only. Assign each staff member a unique email. They can create their login from Team Access, verify that email, then sign in there. Only the exact assigned email can activate access to that staff profile.": "للمالك فقط. خصص بريداً إلكترونياً فريداً لكل موظف. يمكن للموظف إنشاء حسابه من صفحة دخول الفريق والتحقق من البريد ثم تسجيل الدخول. يتم تفعيل الحساب فقط باستخدام البريد المخصص لهذا الملف الوظيفي.",
  "Active staff profile": "ملف موظف نشط",
  "Inactive staff profile": "ملف موظف غير نشط",
  "Saving…": "جارٍ الحفظ…",
  "Save email": "حفظ البريد الإلكتروني",
  "Loading staff accounts…": "جارٍ تحميل حسابات الموظفين…",
  "Add a staff profile first, then assign its login email here.": "أضف ملف الموظف أولاً، ثم خصص له بريداً إلكترونياً لتسجيل الدخول.",
  "Staff email address": "البريد الإلكتروني للموظف",

  "My Appointments": "مواعيدي",
  "In Service": "قيد الخدمة",
  "Completed": "مكتمل",
  "Cancelled": "ملغى",
  "No-Show": "لم يحضر",
  "Only an email assigned by the salon owner to an active staff profile can activate staff access after verification. This sign-up does not create owner or manager access.": "يمكن تفعيل صلاحية الموظف فقط باستخدام بريد إلكتروني حدده مالك الصالون لملف موظف نشط وبعد التحقق منه. لا ينشئ هذا التسجيل صلاحية مالك أو مدير.",
  "This account has no active owner, manager, or staff access. Staff must use the verified email assigned by the salon owner.": "لا يملك هذا الحساب صلاحية نشطة. يجب على الموظف استخدام البريد الإلكتروني الموثق الذي حدده مالك الصالون.",
  "Staff login created. Check the assigned email and verify it, then sign in here. Access is activated only if the salon owner assigned this exact email to an active staff profile.": "تم إنشاء حساب الموظف. تحقق من البريد الإلكتروني المخصص ثم سجل الدخول هنا. يتم تفعيل الصلاحية فقط إذا كان مالك الصالون قد خصص هذا البريد نفسه لملف موظف نشط.",
  'Checking secure team access…': 'جارٍ التحقق من صلاحية دخول الفريق…',
  'Restricted team area': 'منطقة دخول الفريق المصرح بها',
  'Team access': 'دخول الفريق',
  'Create a staff login using the email assigned by the owner.': 'أنشئ حساب الموظف باستخدام البريد الإلكتروني الذي حدده المالك.',
  'Sign in with your assigned account.': 'سجل الدخول باستخدام الحساب المخصص لك.',
  'Create staff login': 'إنشاء حساب موظف',
  'Staff member? Create your login': 'هل أنت موظف؟ أنشئ حسابك',
  'Already have a staff login? Sign in': 'لديك حساب موظف بالفعل؟ سجل الدخول',
  'Team workspace': 'مساحة عمل الفريق',
  'Only appointments assigned to your staff profile appear here.': 'تظهر هنا المواعيد المخصصة لملفك الوظيفي فقط.',
  'Update status': 'تحديث الحالة',
  'Loading your appointments…': 'جارٍ تحميل مواعيدك…',
  'No assigned appointments yet.': 'لا توجد مواعيد مخصصة لك حالياً.',
  'New bookings assigned to you will appear here.': 'ستظهر هنا الحجوزات الجديدة المخصصة لك.',

  'Activity History': 'سجل النشاط',
  'Security & accountability': 'الأمان والمساءلة',
  'Latest 100 recorded changes. Entries cannot be edited or deleted.': 'أحدث 100 تغيير مسجل. لا يمكن تعديل السجلات أو حذفها.',
  'Refresh': 'تحديث',
  'Loading activity history…': 'جارٍ تحميل سجل النشاط…',
  'No activity has been recorded yet.': 'لم يتم تسجيل أي نشاط بعد.',
  'Changes made after activity logging was enabled will appear here.': 'ستظهر هنا التغييرات التي تتم بعد تفعيل سجل النشاط.',
  'Activity history is unavailable because the database is not configured.': 'سجل النشاط غير متاح لأن قاعدة البيانات غير مهيأة.',
  'Created': 'تم الإنشاء', 'Updated': 'تم التحديث', 'Deleted': 'تم الحذف',
  'Changed fields': 'الحقول التي تم تغييرها',
  'owner': 'المالك', 'manager': 'المدير', 'Staff member': 'الموظف', 'customer': 'العميل', 'system': 'النظام',
  'salons': 'إعدادات الصالون', 'salon_members': 'صلاحيات المستخدمين',
  'bookings': 'الحجوزات', 'booking_services': 'خدمات الحجز', 'customers': 'العملاء',
  'services': 'الخدمات', 'staff': 'الموظفون', 'staff_services': 'خدمات الموظفين',
  'staff_working_hours': 'ساعات العمل', 'staff_time_off': 'الإجازات',
  'status': 'الحالة', 'payment_status': 'حالة الدفع', 'payment_method': 'طريقة الدفع',
  'price': 'السعر', 'duration_minutes': 'المدة', 'is_active': 'نشط',
  'start_time': 'وقت البداية', 'end_time': 'وقت النهاية', 'is_day_off': 'يوم إجازة',
  'role': 'الصلاحية', 'name': 'الاسم', 'name_ar': 'الاسم بالعربية',
  'opening_time': 'وقت الافتتاح', 'closing_time': 'وقت الإغلاق',
  'vat_enabled': 'ضريبة القيمة المضافة مفعلة', 'vat_percent': 'نسبة الضريبة',
  'currency': 'العملة', 'phone': 'الهاتف', 'email': 'البريد الإلكتروني',

  'Customer Portal': 'بوابة العملاء', 'Owner Dashboard': 'لوحة تحكم المالك',
  'Sign In': 'تسجيل الدخول', 'Your Visits': 'زياراتك', 'Sign out': 'تسجيل الخروج',
  'Customer account': 'حساب العميل', 'Enter your email and we will send you a secure sign-in link.': 'أدخل بريدك الإلكتروني وسنرسل إليك رابط تسجيل دخول آمن.',
  'Sign-in is not configured yet.': 'لم يتم إعداد تسجيل الدخول بعد.', 'Check your inbox for the secure sign-in link.': 'تحقق من بريدك الوارد للحصول على رابط تسجيل الدخول الآمن.',
  'Sending…': 'جارٍ الإرسال…', 'Send sign-in link': 'إرسال رابط تسجيل الدخول',
  'Salon & Spa': 'صالون وسبا', 'Book Appointment': 'احجز موعداً', 'My Bookings': 'حجوزاتي',
  'Client Rating': 'تقييم العملاء', 'Specialists': 'الأخصائيون', 'Instant Booking': 'حجز فوري',
  'The Menu': 'قائمة الخدمات', 'Services': 'الخدمات', 'All': 'الكل',
  'Hair Studio': 'العناية بالشعر', 'Spa & Massage': 'السبا والمساج', 'Nails': 'العناية بالأظافر', 'Facial & Glow': 'العناية بالوجه والإشراقة',
  'Add': 'إضافة', 'min': 'دقيقة', 'The Artists': 'خبراؤنا', 'Meet Our Specialists': 'تعرّف على أخصائيينا',
  'Available Today': 'متاح اليوم', 'Off Duty': 'خارج أوقات العمل', 'Available': 'متاح', 'Off': 'غير متاح',
  'Book with': 'احجز مع', 'No services in this category yet.': 'لا توجد خدمات في هذه الفئة حالياً.',
  'Your visits': 'زياراتك', 'No bookings yet.': 'لا توجد حجوزات بعد.', 'Close': 'إغلاق',
  'Create Account': 'إنشاء حساب', 'Create a customer account to manage your appointments.': 'أنشئ حساب عميل لإدارة مواعيدك.',
  'Password': 'كلمة المرور', 'Account created. Check your email to verify your address before signing in.': 'تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيد عنوانك قبل تسجيل الدخول.',
  'Authentication is not configured yet.': 'لم يتم إعداد المصادقة بعد.', 'Please wait…': 'يرجى الانتظار…',
  'Please sign in with your verified email to view your visits.': 'يرجى تسجيل الدخول باستخدام بريدك الإلكتروني الموثق لعرض زياراتك.',
  'Loading your visits…': 'جارٍ تحميل زياراتك…', 'Your confirmed appointments will appear here.': 'ستظهر مواعيدك المؤكدة هنا.',
  'Appointment': 'الموعد', 'Assigned specialist': 'الأخصائي المحدد', 'Paid': 'مدفوع',
  'Chat on WhatsApp': 'تواصل عبر واتساب', 'Open': 'مفتوح',
  'Reserve Your Ritual': 'احجز تجربتك', 'Appointment Pass': 'بطاقة الموعد الرقمية',
  'Step': 'الخطوة', 'of': 'من', 'Specialist': 'الأخصائي', 'Date & Time': 'التاريخ والوقت',
  'Details': 'التفاصيل', 'Confirmed': 'تم التأكيد', 'Continue': 'متابعة', 'Back': 'رجوع',
  'Done': 'تم', 'Confirm Booking': 'تأكيد الحجز', 'Total': 'الإجمالي',
  'Any Available Specialist': 'أي أخصائي متاح', 'Fastest option — we assign the best match.': 'الخيار الأسرع — سنختار لك الأنسب.',
  'Choose a date': 'اختر التاريخ', 'Choose a time': 'اختر الوقت',
  'Checking availability…': 'جارٍ التحقق من المواعيد المتاحة…',
  'No available times for this date.': 'لا توجد مواعيد متاحة في هذا اليوم.', 'Full name': 'الاسم الكامل',
  'Phone': 'رقم الهاتف', 'Email': 'البريد الإلكتروني', 'Notes (optional)': 'ملاحظات (اختياري)',
  'Payment option': 'طريقة الدفع', 'Pay Now (Online)': 'ادفع الآن (إلكترونياً)',
  'Card / Apple Pay (unavailable)': 'البطاقة / Apple Pay (غير متاح)',
  'Card / Apple Pay (not configured)': 'البطاقة / Apple Pay (غير مفعّل)',
  'Secure instant payment. Reserved instantly.': 'دفع آمن وفوري مع تأكيد الحجز.',
  'Pay at Salon': 'الدفع في الصالون', 'Settle in person on the day of your visit.': 'ادفع في الصالون يوم زيارتك.',
  'Slots are filtered for the selected specialist. Choose “Any Available Specialist” to see all openings.': 'تمت تصفية الأوقات حسب الأخصائي المحدد. اختر «أي أخصائي متاح» لعرض جميع الأوقات.',
  'You\'re booked': 'تم حجز موعدك', 'Digital Appointment Pass': 'بطاقة الموعد الرقمية',
  'Payment': 'الدفع', 'Status': 'الحالة', 'When': 'الموعد', 'Paid Online': 'مدفوع إلكترونياً',
  'Due at Salon': 'مستحق في الصالون', 'Payment pending': 'بانتظار الدفع',
  'Subtotal': 'المجموع الفرعي', 'VAT': 'ضريبة القيمة المضافة',
  'Any Specialist': 'أي أخصائي', 'Your booking is confirmed.': 'تم تأكيد حجزك.',
  'Booking confirmed!': 'تم تأكيد الحجز!', 'All rights reserved.': 'جميع الحقوق محفوظة.',
  'Signature Precision Cut': 'قصّة متقنة مميزة',
  'Architectural cut tailored to face shape, finished with a blow-dry ritual.': 'قصّة مصممة لتناسب ملامح الوجه، تتبعها جلسة تجفيف وتصفيف.',
  'Lumière Balayage': 'بالياج لومير',
  'Hand-painted dimensional color with a custom gloss seal.': 'تلوين يدوي متعدد الأبعاد مع لمسة لمعان نهائية.',
  'Silk Press & Shine': 'تنعيم حريري ولمعان',
  'Thermal smoothing treatment for mirror-like shine.': 'علاج حراري لتنعيم الشعر ومنحه لمعاناً كالمرآة.',
  'Deep Tissue Massage': 'مساج الأنسجة العميقة',
  'Targeted pressure therapy to release chronic tension.': 'تقنيات ضغط مركزة لتخفيف التوتر والشد العضلي.',
  'Hot Stone Ritual': 'طقوس الأحجار الساخنة',
  'Warm basalt stones melt stress along the spine.': 'جلسة تدليك مريحة باستخدام أحجار دافئة.',
  'Aroma Swedish Escape': 'جلسة سويدية عطرية',
  'Flowing strokes with bespoke essential-oil blends.': 'تدليك مريح بمزيج مختار من الزيوت العطرية.',
  'Gel Manicure Couture': 'مانيكير جل فاخر',
  'Chip-resistant gel color sculpted to perfection.': 'طلاء جل يدوم طويلاً مع عناية دقيقة بالأظافر.',
  'Luxury Spa Pedicure': 'باديكير سبا فاخر',
  'Soak, exfoliation, massage, and flawless polish.': 'نقع وتقشير وتدليك مع طلاء نهائي متقن.',
  'Nail Art Atelier': 'فن الأظافر',
  'Hand-painted miniatures or chrome and foil finishes.': 'تصاميم فنية مخصصة ولمسات نهائية فاخرة.',
  '24K Gold Radiance Facial': 'عناية إشراقة الذهب عيار 24',
  'Gold-infused serum with lifting massage and mask.': 'سيروم غني بالذهب مع تدليك لشد البشرة وقناع مغذٍ.',
  'Hydra Glow Resurfacing': 'تجديد البشرة والترطيب',
  'Gentle resurfacing with hyaluronic infusion.': 'تقشير لطيف للبشرة مع تعزيز حمض الهيالورونيك.',
  'Bridal Glow Ensemble': 'إشراقة العروس',
  'Full pre-event glow: facial, peel, and brow shaping.': 'جلسة ما قبل المناسبة تشمل العناية بالوجه والتقشير وتنسيق الحواجب.',
  'Master Colorist': 'خبيرة تلوين متقدمة', 'Senior Hair Stylist': 'مصفف شعر أول',
  'Spa Therapist': 'أخصائية علاج سبا', 'Nail Artist': 'خبيرة فن الأظافر',
  'Aesthetician': 'أخصائية عناية بالبشرة',
  'added to your booking': 'أُضيفت إلى حجزك',
  'Balayage': 'بالياج', 'Color Correction': 'تصحيح اللون', 'Editorial': 'تصفيف تحريري',
  'Precision Cuts': 'قصّات دقيقة', 'Silk Press': 'تنعيم حريري', 'Men’s Grooming': 'عناية الرجال',
  'Deep Tissue': 'الأنسجة العميقة', 'Hot Stone': 'الأحجار الساخنة', 'Aromatherapy': 'العلاج بالروائح',
  'Gel Couture': 'جل فاخر', 'Nail Art': 'فن الأظافر', 'Spa Pedicure': 'باديكير سبا',
  'Gold Facials': 'عناية الذهب للوجه', 'Resurfacing': 'تجديد البشرة', 'Bridal Glow': 'إشراقة العروس',
  'Open Tue–Sun,': 'مفتوح من الثلاثاء إلى الأحد،',
  'Where beauty is sculpted, not rushed.': 'حيث يُصاغ الجمال بعناية ودون استعجال.',
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    try { return localStorage.getItem('salonpas.language') === 'ar' ? 'ar' : 'en'; } catch { return 'en'; }
  });
  const setLanguage = (next: Language) => setLanguageState(next);
  useEffect(() => {
    try { localStorage.setItem('salonpas.language', language); } catch { /* storage may be unavailable */ }
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);
  const value = useMemo<I18n>(() => ({
    language, isArabic: language === 'ar', dir: language === 'ar' ? 'rtl' : 'ltr',
    setLanguage, t: (key: string) => language === 'ar' ? (ar[key] ?? key) : key,
  }), [language]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useI18n() {
  const value = useContext(Context);
  if (!value) throw new Error('useI18n must be used within I18nProvider');
  return value;
}
