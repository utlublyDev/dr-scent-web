/**
 * Chat widget copy.
 *
 * Kept next to the widget rather than in `lib/i18n.ts` because this is one self-contained
 * surface with its own vocabulary (statuses, OTP states, retry). Both languages are complete:
 * no key exists in one language only, so the panel can never show English in an Arabic store.
 */
export type ChatLocale = "en" | "ar";

export type ChatCopy = {
  pill: string;
  pillShort: string;
  title: string;
  subtitleAi: string;
  subtitleWaiting: string;
  subtitleHuman: string;
  subtitleOffline: string;
  close: string;
  minimise: string;
  greetingFallback: string;
  composerPlaceholder: string;
  send: string;
  sending: string;
  typing: string;
  reconnecting: string;
  offline: string;
  retry: string;
  empty: string;
  addToCart: string;
  adding: string;
  added: string;
  outOfStock: string;
  viewProduct: string;
  staffLabel: string;
  youLabel: string;
  quickActions: string;
  trackOrder: string;
  linkWhatsApp: string;
  identityVerified: string;
  identityEmailVerified: string;
  emailTitle: string;
  emailHelp: string;
  emailPlaceholder: string;
  phoneTitle: string;
  phoneHelp: string;
  phonePlaceholder: string;
  codeTitle: string;
  codeHelp: string;
  codePlaceholder: string;
  submit: string;
  cancel: string;
  resend: string;
  resendIn: string;
  working: string;
  invalidCode: string;
  sendFailed: string;
  linkFailed: string;
  emailSent: string;
  phoneSent: string;
  linkedOk: string;
  humanNotice: string;
  waitingNotice: string;
  charsLeft: string;
  /** Shopping-first entry: the pill sells the catalogue, not customer service. */
  pillShop: string;
  pillDismiss: string;
  titleAi: string;
  subtitleAssistant: string;
  menu: string;
  talkToHuman: string;
  bestSellersPrompt: string;
  /* ---- Phase 15: in-chat add-to-cart completion ---- */
  inCart: string;
  chooseOption: string;
  confirmAdd: string;
  total: string;
  qtyMinus: string;
  qtyPlus: string;
  addFailed: string;
  addedBubble: string;
  upsellTitle: string;
  chipCheckout: string;
  chipContinue: string;
  chipViewCart: string;
  addMoreForFree: string;
  freeDeliveryUnlocked: string;
  freeDelivery: string;
  /**
   * Quick replies are label + prompt on purpose: the label is the shopper's intent, the prompt is
   * a sentence the frozen catalogue API can actually answer (its search is keyword based, so
   * "Best sellers" alone matches nothing). Proven against the live store, both languages.
   */
  starterChips: { label: string; prompt: string }[];
};

export const CHAT_COPY: Record<ChatLocale, ChatCopy> = {
  en: {
    pill: "Chat with Dr. Scent",
    pillShort: "Chat",
    title: "Dr. Scent consultant",
    subtitleAi: "AI consultant · replies in seconds",
    subtitleWaiting: "Connecting you to a scent consultant",
    subtitleHuman: "Dr. Scent team · here with you",
    subtitleOffline: "Reconnecting to the consultant",
    close: "Close chat",
    minimise: "Minimise chat",
    greetingFallback: "Welcome to Dr. Scent. How can I help you today?",
    composerPlaceholder: "Ask about a scent, an order, or delivery…",
    send: "Send",
    sending: "Sending",
    typing: "Consultant is typing…",
    reconnecting: "Reconnecting…",
    offline: "No connection to the consultant. Your messages are kept.",
    retry: "Retry",
    empty: "Start with a question — the consultant answers in seconds.",
    addToCart: "Add to cart",
    adding: "Adding…",
    added: "Added",
    outOfStock: "Out of stock",
    viewProduct: "View product",
    staffLabel: "Dr. Scent team",
    youLabel: "You",
    quickActions: "Quick actions",
    trackOrder: "Track my order",
    linkWhatsApp: "Link WhatsApp",
    identityVerified: "WhatsApp linked",
    identityEmailVerified: "Email verified",
    emailTitle: "Verify your email",
    emailHelp: "Send the email you ordered with and we will verify it so the consultant can read your orders.",
    emailPlaceholder: "name@example.com",
    phoneTitle: "Link your WhatsApp",
    phoneHelp: "Enter your WhatsApp number. We send a code on WhatsApp to prove the number is yours, then your chat continues on both.",
    phonePlaceholder: "+971 50 000 0000",
    codeTitle: "Enter the 6-digit code",
    codeHelp: "We sent a 6-digit code. It expires in a few minutes.",
    codePlaceholder: "000000",
    submit: "Confirm",
    cancel: "Cancel",
    resend: "Resend code",
    resendIn: "Resend in",
    working: "Working…",
    invalidCode: "That code is not right. Check the six digits and try again.",
    sendFailed: "That message did not go through. Try again.",
    linkFailed: "That number could not be verified. Check it and try again.",
    emailSent: "Code sent. Check your inbox (and spam).",
    phoneSent: "If that number has an account, the code is on its way on WhatsApp.",
    linkedOk: "WhatsApp linked. The consultant can see your history on both channels.",
    humanNotice: "A colleague from Dr. Scent has this chat.",
    waitingNotice: "A colleague will reply here shortly.",
    charsLeft: "characters left",
    pillShop: "Shop Best Sellers",
    pillDismiss: "Dismiss",
    titleAi: "Dr. Scent AI",
    subtitleAssistant: "Shopping assistant",
    menu: "More options",
    talkToHuman: "Talk to a human",
    // Phase 14 (Fix A): the store answers best sellers and offers for real now, so the pill
    // and the chips send what they say.
    bestSellersPrompt: "show me your best sellers",
    inCart: "In your cart",
    chooseOption: "Choose an option",
    confirmAdd: "Confirm",
    total: "Total",
    qtyMinus: "Decrease quantity",
    qtyPlus: "Increase quantity",
    addFailed: "Could not add to cart. Please try again.",
    addedBubble: "Added to your cart",
    upsellTitle: "Customers also love",
    chipCheckout: "Checkout",
    chipContinue: "Continue shopping",
    chipViewCart: "View cart",
    addMoreForFree: "more for free delivery",
    freeDeliveryUnlocked: "Free delivery unlocked",
    freeDelivery: "Free delivery",
    starterChips: [
      { label: "Best sellers", prompt: "show me your best sellers" },
      { label: "Today's offers", prompt: "what are today's offers?" },
      { label: "Diffusers", prompt: "what diffuser do you recommend for a living room?" },
      { label: "Aroma oils", prompt: "show me your aroma oils" },
    ],
  },
  ar: {
    pill: "تحدث مع دكتور سينت",
    pillShort: "محادثة",
    title: "مستشار دكتور سينت",
    subtitleAi: "مستشار ذكي · يرد خلال ثوانٍ",
    subtitleWaiting: "نوصلك بمستشار عطور",
    subtitleHuman: "فريق دكتور سينت · معك الآن",
    subtitleOffline: "إعادة الاتصال بالمستشار",
    close: "إغلاق المحادثة",
    minimise: "تصغير المحادثة",
    greetingFallback: "أهلاً وسهلاً فيك في دكتور سينت. كيف أقدر أساعدك اليوم؟",
    composerPlaceholder: "اسأل عن عطر، أو طلب، أو التوصيل…",
    send: "إرسال",
    sending: "جارٍ الإرسال",
    typing: "المستشار يكتب…",
    reconnecting: "إعادة الاتصال…",
    offline: "لا يوجد اتصال بالمستشار. رسائلك محفوظة.",
    retry: "إعادة المحاولة",
    empty: "ابدأ بسؤالك — المستشار يرد خلال ثوانٍ.",
    addToCart: "أضف للسلة",
    adding: "جارٍ الإضافة…",
    added: "تمت الإضافة",
    outOfStock: "غير متوفر",
    viewProduct: "عرض المنتج",
    staffLabel: "فريق دكتور سينت",
    youLabel: "أنت",
    quickActions: "إجراءات سريعة",
    trackOrder: "تتبع طلبي",
    linkWhatsApp: "ربط واتساب",
    identityVerified: "واتساب مربوط",
    identityEmailVerified: "البريد موثّق",
    emailTitle: "توثيق بريدك الإلكتروني",
    emailHelp: "أرسل البريد الذي طلبت به ونوثّقه ليتمكن المستشار من قراءة طلباتك.",
    emailPlaceholder: "name@example.com",
    phoneTitle: "ربط واتساب",
    phoneHelp: "أدخل رقم واتساب. نرسل كود على واتساب للتأكد أن الرقم لك، وبعدها تكمل المحادثة على القناتين.",
    phonePlaceholder: "+971 50 000 0000",
    codeTitle: "أدخل الكود المكوّن من ٦ أرقام",
    codeHelp: "أرسلنا كوداً من ٦ أرقام. تنتهي صلاحيته بعد دقائق.",
    codePlaceholder: "000000",
    submit: "تأكيد",
    cancel: "إلغاء",
    resend: "إعادة إرسال الكود",
    resendIn: "إعادة الإرسال بعد",
    working: "جارٍ التنفيذ…",
    invalidCode: "الكود غير صحيح. تأكد من الأرقام الستة وحاول مرة أخرى.",
    sendFailed: "لم تُرسل الرسالة. حاول مرة أخرى.",
    linkFailed: "تعذّر التحقق من الرقم. تأكد منه وحاول مرة أخرى.",
    emailSent: "أُرسل الكود. تحقق من بريدك (ومجلد الرسائل غير المرغوبة).",
    phoneSent: "لو هذا الرقم مسجّل عندنا، الكود في طريقه على واتساب.",
    linkedOk: "تم ربط واتساب. المستشار يرى سجلك على القناتين.",
    humanNotice: "أحد زملاء دكتور سينت يتابع هذه المحادثة.",
    waitingNotice: "سيرد عليك أحد الزملاء هنا بعد قليل.",
    charsLeft: "حرفاً متبقياً",
    pillShop: "تسوّق الأكثر مبيعاً",
    pillDismiss: "إخفاء",
    titleAi: "دكتور سينت AI",
    subtitleAssistant: "مساعد التسوق",
    menu: "خيارات",
    talkToHuman: "التحدث مع موظف",
    bestSellersPrompt: "أرني الأكثر مبيعاً",
    inCart: "في سلتك",
    chooseOption: "اختر الخيار",
    confirmAdd: "تأكيد",
    total: "الإجمالي",
    qtyMinus: "تقليل الكمية",
    qtyPlus: "زيادة الكمية",
    addFailed: "تعذّرت الإضافة للسلة. حاول مرة أخرى.",
    addedBubble: "أُضيف إلى سلتك",
    upsellTitle: "عملاء اشتروا أيضاً",
    chipCheckout: "إتمام الطلب",
    chipContinue: "متابعة التسوق",
    chipViewCart: "عرض السلة",
    addMoreForFree: "أخرى للتوصيل المجاني",
    freeDeliveryUnlocked: "التوصيل المجاني مفعّل",
    freeDelivery: "توصيل مجاني",
    starterChips: [
      { label: "الأكثر مبيعاً", prompt: "أرني الأكثر مبيعاً" },
      { label: "عروض اليوم", prompt: "عندكم عروض اليوم؟" },
      { label: "أجهزة التعطير", prompt: "وش تنصحني بجهاز تعطير لغرفة الجلوس؟" },
      { label: "الزيوت العطرية", prompt: "أرني الزيوت العطرية" },
    ],
  },
};
