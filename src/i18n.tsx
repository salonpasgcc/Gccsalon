import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';

export type Language = 'en' | 'ar';
type I18n = { language: Language; isArabic: boolean; dir: 'ltr' | 'rtl'; setLanguage: (language: Language) => void; t: (key: string) => string };
const Context = createContext<I18n | null>(null);

const ar: Record<string, string> = {
  'Customer Portal': 'بوابة العملاء', 'Owner Dashboard': 'لوحة تحكم المالك',
  'Salon & Spa': 'صالون وسبا', 'Book Appointment': 'احجز موعداً', 'My Bookings': 'حجوزاتي',
  'Client Rating': 'تقييم العملاء', 'Specialists': 'الأخصائيون', 'Instant Booking': 'حجز فوري',
  'All': 'الكل', 'Add': 'إضافة', 'Off': 'غير متاح', 'Book with': 'احجز مع',
  'Choose a date': 'اختر التاريخ', 'Choose a time': 'اختر الوقت',
  'Full name': 'الاسم الكامل', 'Phone': 'رقم الهاتف', 'Email': 'البريد الإلكتروني',
  'Notes (optional)': 'ملاحظات (اختياري)', 'Continue': 'متابعة', 'Back': 'رجوع',
  'Done': 'تم', 'Confirm Booking': 'تأكيد الحجز', 'Payment pending': 'بانتظار الدفع',
  'Card / Apple Pay (not configured)': 'البطاقة / Apple Pay (غير مفعّل)',
  'Booking confirmed!': 'تم تأكيد الحجز!', 'You\'re booked': 'تم حجز موعدك',
  'A confirmation was sent to': 'تم إرسال التأكيد إلى', 'No services in this category yet.': 'لا توجد خدمات في هذه الفئة حالياً.',
  'Slots are filtered for the selected specialist. Choose “Any Available Specialist” to see all openings.': 'تمت تصفية الأوقات حسب الأخصائي المحدد. اختر «أي أخصائي متاح» لعرض جميع الأوقات.',
  'Chat on WhatsApp': 'تواصل عبر واتساب', 'All rights reserved.': 'جميع الحقوق محفوظة.',
  'Salon & Spa': 'صالون وسبا', 'Book Appointment': 'احجز موعداً', 'My Bookings': 'حجوزاتي',
  'Client Rating': 'تقييم العملاء', 'Specialists': 'الأخصائيون', 'Instant Booking': 'حجز فوري',
  'The Menu': 'قائمة الخدمات', 'Services': 'الخدمات', 'All': 'الكل',
  'Hair Studio': 'العناية بالشعر', 'Spa & Massage': 'السبا والمساج', 'Nails': 'العناية بالأظافر', 'Facial & Glow': 'العناية بالوجه والإشراقة',
  'Add': 'إضافة', 'min': 'دقيقة', 'The Artists': 'خبراؤنا', 'Meet Our Specialists': 'تعرّف على أخصائيينا',
  'Available Today': 'متاح اليوم', 'Off Duty': 'خارج أوقات العمل', 'Available': 'متاح',
  'Book with': 'احجز مع', 'No services in this category yet.': 'لا توجد خدمات في هذه الفئة حالياً.',
  'Your visits': 'زياراتك', 'No bookings yet.': 'لا توجد حجوزات بعد.', 'Close': 'إغلاق',
  'Chat on WhatsApp': 'تواصل عبر واتساب', 'Open': 'مفتوح',
  'Reserve Your Ritual': 'احجز تجربتك', 'Appointment Pass': 'بطاقة الموعد الرقمية',
  'Step': 'الخطوة', 'of': 'من', 'Specialist': 'الأخصائي', 'Date & Time': 'التاريخ والوقت',
  'Details': 'التفاصيل', 'Confirmed': 'تم التأكيد', 'Continue': 'متابعة', 'Back': 'رجوع',
  'Done': 'تم', 'Confirm Booking': 'تأكيد الحجز', 'Total': 'الإجمالي',
  'Any Available Specialist': 'أي أخصائي متاح', 'Fastest option — we assign the best match.': 'الخيار الأسرع — سنختار لك الأنسب.',
  'Choose a date': 'اختر التاريخ', 'Choose a time': 'اختر الوقت', 'Full name': 'الاسم الكامل',
  'Phone': 'رقم الهاتف', 'Email': 'البريد الإلكتروني', 'Notes (optional)': 'ملاحظات (اختياري)',
  'Payment option': 'طريقة الدفع', 'Pay Now (Online)': 'ادفع الآن (إلكترونياً)',
  'Card / Apple Pay (unavailable)': 'البطاقة / Apple Pay (غير متاح)',
  'Secure instant payment. Reserved instantly.': 'دفع آمن وفوري مع تأكيد الحجز.',
  'Pay at Salon': 'الدفع في الصالون', 'Settle in person on the day of your visit.': 'ادفع في الصالون يوم زيارتك.',
  'Slots are filtered for the selected specialist. Choose “Any Available Specialist” to see all openings.': 'تمت تصفية الأوقات حسب الأخصائي المحدد. اختر «أي أخصائي متاح» لعرض جميع الأوقات.',
  'You\'re booked': 'تم حجز موعدك', 'Digital Appointment Pass': 'بطاقة الموعد الرقمية',
  'Payment': 'الدفع', 'Status': 'الحالة', 'When': 'الموعد', 'Paid Online': 'مدفوع إلكترونياً',
  'Due at Salon': 'مستحق في الصالون', 'Subtotal': 'المجموع الفرعي', 'VAT': 'ضريبة القيمة المضافة',
  'Any Specialist': 'أي أخصائي', 'Your booking is confirmed.': 'تم تأكيد حجزك.',
  'All rights reserved.': 'جميع الحقوق محفوظة.', 'Where beauty is sculpted, not rushed.': 'حيث يُصاغ الجمال بعناية ودون استعجال.',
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
