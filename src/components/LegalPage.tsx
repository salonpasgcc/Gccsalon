import React from 'react';

type LegalKind = 'privacy' | 'terms';

const copy = {
  privacy: {
    en: {
      title: 'Privacy Policy',
      updated: 'Last updated: 26 December 2026',
      intro: 'Salonpas GCC provides an online platform for salon and spa discovery, appointment booking, and salon operations. This policy explains how information is handled when you use the Salonpas GCC website and related services.',
      sections: [
        ['Information we collect', 'Depending on how you use the service, information may include your name, email address, mobile number, appointment details, selected services, and messages you send to us or a participating salon. If you sign in with Google, we receive the basic account information Google shares with the service, such as your name, email address, and profile image where available. We do not receive your Google password.'],
        ['How information is used', 'Information is used to create and manage accounts, arrange and administer appointments, communicate booking updates, provide customer support, maintain platform security, and improve the service. Mobile numbers may be requested during booking so the salon can contact you about your appointment.'],
        ['Bookings and salon operators', 'Appointment information is made available to the salon and its authorized team members as needed to manage your booking and provide the requested service. The salon may separately handle your information under its own privacy practices. Please contact the salon directly for questions about information it independently maintains.'],
        ['Service providers and authentication', 'We use service providers to operate the platform, including Supabase for authentication and data services, Google when you choose Google sign-in, and Vercel for website hosting. These providers process information as needed to deliver their services and under their applicable terms and privacy policies.'],
        ['Sharing and disclosure', 'We do not sell personal information. Information may be shared with the salon handling your appointment, with service providers supporting the platform, or when disclosure is reasonably necessary to comply with law, protect users, or address security and fraud concerns.'],
        ['Retention and security', 'We retain information for as long as reasonably necessary for bookings, account operation, legitimate business needs, and legal obligations. We use reasonable technical and organizational safeguards, but no online service can guarantee absolute security.'],
        ['Your choices and requests', 'You may choose not to use Google sign-in and may use another available sign-in method. You can contact us to ask about access, correction, or deletion requests. Some booking or transaction records may need to be retained where required for operational or legal reasons.'],
        ['Children', 'The platform is intended for people who can legally make their own bookings or who use it with the involvement and permission of a parent or guardian.'],
        ['Changes and contact', 'We may update this policy as the service changes. The latest version will be posted on this page. For privacy questions, contact ederforjohnkill@gmail.com.']
      ]
    },
    ar: {
      title: 'سياسة الخصوصية',
      updated: 'آخر تحديث: 26 ديسمبر 2026',
      intro: 'توفر منصة Salonpas GCC خدمات إلكترونية للتعرّف على الصالونات والمنتجعات الصحية وحجز المواعيد وإدارة أعمال الصالونات. توضح هذه السياسة كيفية التعامل مع المعلومات عند استخدام الموقع والخدمات المرتبطة به.',
      sections: [
        ['المعلومات التي نجمعها', 'بحسب طريقة استخدامك للخدمة، قد تشمل المعلومات اسمك وعنوان بريدك الإلكتروني ورقم هاتفك المحمول وتفاصيل الموعد والخدمات المختارة والرسائل التي ترسلها إلينا أو إلى الصالون المشارك. عند تسجيل الدخول باستخدام Google، نتلقى المعلومات الأساسية التي تشاركها Google مع الخدمة، مثل الاسم والبريد الإلكتروني وصورة الملف الشخصي إن توفرت. لا نتلقى كلمة مرور Google الخاصة بك.'],
        ['كيفية استخدام المعلومات', 'نستخدم المعلومات لإنشاء الحسابات وإدارتها، وتنظيم المواعيد، وإرسال تحديثات الحجز، وتقديم الدعم، وحماية المنصة، وتحسين الخدمة. قد يُطلب رقم الهاتف المحمول أثناء الحجز حتى يتمكن الصالون من التواصل معك بشأن موعدك.'],
        ['الحجوزات ومشغلو الصالونات', 'تُتاح معلومات الموعد للصالون وأعضاء فريقه المصرح لهم بالقدر اللازم لإدارة الحجز وتقديم الخدمة المطلوبة. وقد يتعامل الصالون مع معلوماتك بصورة مستقلة وفق ممارسات الخصوصية الخاصة به. يرجى التواصل مع الصالون مباشرة بشأن المعلومات التي يحتفظ بها بشكل مستقل.'],
        ['مقدمو الخدمات وتسجيل الدخول', 'نستعين بمقدمي خدمات لتشغيل المنصة، بما في ذلك Supabase للمصادقة وخدمات البيانات، وGoogle عند اختيار تسجيل الدخول عبر Google، وVercel لاستضافة الموقع. يعالج هؤلاء مقدمو الخدمات المعلومات اللازمة لتقديم خدماتهم وفق شروطهم وسياسات الخصوصية المعمول بها.'],
        ['مشاركة المعلومات والإفصاح عنها', 'لا نبيع المعلومات الشخصية. وقد تتم مشاركة المعلومات مع الصالون المسؤول عن موعدك، أو مع مقدمي الخدمات الذين يدعمون المنصة، أو عند الضرورة المعقولة للامتثال للقانون أو حماية المستخدمين أو معالجة مسائل الأمن والاحتيال.'],
        ['الاحتفاظ بالمعلومات والأمان', 'نحتفظ بالمعلومات للمدة اللازمة بصورة معقولة لإدارة الحجوزات والحسابات وتلبية احتياجات العمل المشروعة والالتزامات القانونية. ونستخدم تدابير تقنية وتنظيمية معقولة للحماية، لكن لا يمكن لأي خدمة عبر الإنترنت ضمان الأمان المطلق.'],
        ['خياراتك وطلباتك', 'يمكنك عدم استخدام تسجيل الدخول عبر Google واختيار طريقة تسجيل دخول أخرى متاحة. يمكنك التواصل معنا لطلب الاطلاع على معلوماتك أو تصحيحها أو حذفها. وقد يلزم الاحتفاظ ببعض سجلات الحجوزات أو المعاملات لأسباب تشغيلية أو قانونية.'],
        ['الأطفال', 'المنصة مخصصة للأشخاص القادرين قانوناً على إجراء حجوزاتهم بأنفسهم، أو لمن يستخدمونها بمشاركة وموافقة أحد الوالدين أو الوصي.'],
        ['التغييرات والتواصل', 'قد نحدّث هذه السياسة مع تطور الخدمة، وستُنشر أحدث نسخة في هذه الصفحة. للاستفسارات المتعلقة بالخصوصية، تواصل عبر ederforjohnkill@gmail.com.']
      ]
    }
  },
  terms: {
    en: {
      title: 'Terms of Service',
      updated: 'Last updated: 26 December 2026',
      intro: 'These Terms govern your access to and use of the Salonpas GCC website and booking platform. By using the platform, you agree to these Terms. If you do not agree, do not use the service.',
      sections: [
        ['About the platform', 'Salonpas GCC provides technology for discovering participating salons and spas, requesting appointments, and supporting salon operations. Salonpas GCC is a platform provider; the salon you select is responsible for the services it offers and performs.'],
        ['Accounts and accurate information', 'You are responsible for keeping your account credentials secure and for activity under your account. You agree to provide accurate and current contact and booking information, including a reachable mobile number when requested to complete a booking. Notify us if you believe your account has been accessed without permission.'],
        ['Appointments', 'A booking request is subject to the availability and confirmation shown by the platform or the salon. Review the selected salon, service, staff member, date, time, and price before confirming. Contact the salon directly about changes, late arrivals, cancellations, or service-specific requirements. A salon may apply its own clearly communicated booking and cancellation rules.'],
        ['Services, prices, and payments', 'Services, prices, duration, availability, and payment options are provided by the participating salon and may change. Any payment, deposit, refund, or cancellation arrangement is subject to the information shown at booking and the salon’s applicable policies. Salonpas GCC does not itself perform salon services.'],
        ['Acceptable use', 'Do not misuse the platform, interfere with its operation, attempt unauthorized access, submit false or misleading information, infringe another person’s rights, or use the service for unlawful purposes.'],
        ['Availability and changes', 'We may update, suspend, or discontinue parts of the platform to maintain or improve the service, address security issues, or comply with legal requirements. We do not guarantee uninterrupted or error-free availability.'],
        ['Third-party services', 'The platform may rely on or link to third-party services, including Google sign-in and salon-operated services. Those services are governed by their own terms and policies.'],
        ['Disclaimer and liability', 'To the extent permitted by applicable law, the platform is provided on an “as available” basis. We are not responsible for the acts or omissions of a salon or for the quality or outcome of services provided by a salon. Nothing in these Terms excludes liability that cannot lawfully be excluded.'],
        ['Changes, governing law, and contact', 'We may revise these Terms by posting an updated version on this page. Your continued use after an update means you accept the revised Terms. Applicable mandatory consumer rights and laws remain unaffected. For questions, contact ederforjohnkill@gmail.com.']
      ]
    },
    ar: {
      title: 'شروط الخدمة',
      updated: 'آخر تحديث: 26 ديسمبر 2026',
      intro: 'تنظم هذه الشروط دخولك إلى موقع Salonpas GCC ومنصة الحجز واستخدامهما. باستخدام المنصة، فإنك توافق على هذه الشروط. إذا لم توافق عليها، يُرجى عدم استخدام الخدمة.',
      sections: [
        ['نبذة عن المنصة', 'توفر Salonpas GCC تقنية للتعرّف على الصالونات والمنتجعات الصحية المشاركة وطلب المواعيد ودعم عمليات الصالونات. تعمل Salonpas GCC كمزود للمنصة التقنية، بينما يكون الصالون الذي تختاره مسؤولاً عن الخدمات التي يعرضها ويقدمها.'],
        ['الحسابات ودقة المعلومات', 'أنت مسؤول عن الحفاظ على سرية بيانات الدخول وعن الأنشطة التي تتم عبر حسابك. توافق على تقديم معلومات صحيحة ومحدثة للتواصل والحجز، بما في ذلك رقم هاتف محمول يمكن الوصول إليك من خلاله عند طلبه لإكمال الحجز. أبلغنا إذا اعتقدت أن حسابك قد تم الوصول إليه دون إذن.'],
        ['المواعيد', 'يخضع طلب الحجز للتوافر والتأكيد المعروض من المنصة أو الصالون. يرجى مراجعة الصالون والخدمة والموظف والتاريخ والوقت والسعر قبل التأكيد. تواصل مع الصالون مباشرة بشأن التعديلات أو التأخر أو الإلغاء أو متطلبات الخدمة. وقد يطبق الصالون قواعد الحجز والإلغاء الخاصة به متى تم توضيحها لك.'],
        ['الخدمات والأسعار والمدفوعات', 'يحدد الصالون المشارك الخدمات والأسعار والمدة والتوافر وخيارات الدفع، وقد تتغير. وتخضع أي مدفوعات أو عربون أو استرداد أو ترتيبات إلغاء للمعلومات المعروضة عند الحجز ولسياسات الصالون المعمول بها. لا تقدم Salonpas GCC خدمات الصالون بنفسها.'],
        ['الاستخدام المقبول', 'يُحظر إساءة استخدام المنصة أو تعطيل تشغيلها أو محاولة الوصول غير المصرح به أو تقديم معلومات كاذبة أو مضللة أو انتهاك حقوق الآخرين أو استخدام الخدمة لأغراض غير قانونية.'],
        ['التوافر والتغييرات', 'يجوز لنا تحديث أجزاء من المنصة أو تعليقها أو إيقافها لصيانة الخدمة أو تحسينها أو معالجة مسائل أمنية أو الامتثال للمتطلبات القانونية. ولا نضمن توافر الخدمة دون انقطاع أو خلوها من الأخطاء.'],
        ['خدمات الجهات الخارجية', 'قد تعتمد المنصة على خدمات جهات خارجية أو تتضمن روابط إليها، بما في ذلك تسجيل الدخول عبر Google والخدمات التي يديرها الصالون. وتخضع تلك الخدمات لشروطها وسياساتها الخاصة.'],
        ['إخلاء المسؤولية وحدودها', 'إلى الحد الذي يسمح به القانون المعمول به، تُقدم المنصة وفقاً للتوافر. ولا نتحمل مسؤولية أفعال الصالون أو امتناعه عن الفعل أو جودة الخدمات التي يقدمها أو نتائجها. ولا تستبعد هذه الشروط أي مسؤولية لا يجوز استبعادها قانوناً.'],
        ['التغييرات والقانون والتواصل', 'يجوز لنا تعديل هذه الشروط بنشر نسخة محدثة في هذه الصفحة. ويعني استمرارك في استخدام الخدمة بعد التحديث موافقتك على الشروط المعدلة. ولا تتأثر حقوق المستهلك الإلزامية والقوانين واجبة التطبيق. للاستفسارات، تواصل عبر ederforjohnkill@gmail.com.']
      ]
    }
  }
} as const;

export function LegalPage({ kind }: { kind: LegalKind }) {
  const [language, setLanguage] = React.useState<'en' | 'ar'>('en');
  const page = copy[kind][language];
  return <main className="min-h-screen bg-obsidian-950 px-5 py-10 text-pearl-100 sm:px-8" dir={language === 'ar' ? 'rtl' : 'ltr'}>
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex items-center justify-between gap-4">
        <a href="/" className="font-display text-lg tracking-wide text-gold-300">Salonpas GCC</a>
        <button type="button" onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')} className="rounded-full border border-white/15 px-4 py-2 text-sm text-pearl-100 hover:border-gold-400/60">{language === 'en' ? 'العربية' : 'English'}</button>
      </div>
      <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-xl sm:p-10">
        <h1 className="font-display text-3xl text-pearl-50">{page.title}</h1>
        <p className="mt-2 text-xs text-pearl-400">{page.updated}</p>
        <p className="mt-7 text-sm leading-8 text-pearl-200">{page.intro}</p>
        <div className="mt-8 space-y-7">
          {page.sections.map(([heading, body]) => <section key={heading}>
            <h2 className="text-base font-semibold text-gold-300">{heading}</h2>
            <p className="mt-2 text-sm leading-8 text-pearl-200">{body}</p>
          </section>)}
        </div>
        <footer className="mt-10 border-t border-white/10 pt-5 text-xs text-pearl-400">
          <a href="/privacy" className="underline underline-offset-4">Privacy Policy</a>
          <span className="mx-3">·</span>
          <a href="/terms" className="underline underline-offset-4">Terms of Service</a>
        </footer>
      </article>
    </div>
  </main>;
}
