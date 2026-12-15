/* i18n.js — واجهة عربي/إنجليزي. الريبورتات نفسها إنجليزي دايمًا */
(function () {
  'use strict';

  var STRINGS = {
    ar: {
      appTitle: 'ريبورتات السيشن',
      appSub: 'أداة توتر iSchool',
      navWeek: 'الأسبوع',
      navStudents: 'الطلاب',
      navSettings: 'الإعدادات',
      navArchive: 'الأرشيف',
      setupPwLabel: 'كلمة سر للأداة',
      setupPwHint: '٦ حروف على الأقل. بتتخزن كهاش بس، ومش بتتبعت لأي مكان، وبتتطلب قبل مسح البيانات.',
      setupPwConfirm: 'تأكيد كلمة السر',
      errPwShort: 'كلمة السر لازم ٦ حروف على الأقل.',
      errPwMismatch: 'كلمة السر وتأكيدها مش زي بعض.',
      errPwWrong: 'كلمة السر غلط.',
      errGeneric: 'حصل خطأ. جرّب تاني.',
      pwTitle: 'تغيير كلمة السر',
      pwCurrent: 'كلمة السر الحالية',
      pwNew: 'كلمة السر الجديدة',
      pwSave: 'تغيير كلمة السر',
      pwSaved: 'كلمة السر اتغيرت ✓',
      dataTitle: 'بياناتك',
      dataSub: 'كل حاجة محفوظة في المتصفح ده على الجهاز ده. الملف اللي بيطلع من التصدير هو النسخة الاحتياطية الوحيدة.',
      exportBtn: 'تصدير كل البيانات (JSON)',
      exportDone: 'الملف اتنزل ✓',
      wipeTitle: 'مسح كل البيانات',
      wipeSub: 'بيمسح كل الطلبة والسيشنات والريبورتات من المتصفح ده.',
      wipeBtn: 'مسح الكل',
      wipeModalTitle: 'مسح كل البيانات نهائيًا',
      wipeWarn1: 'البيانات دي مش هينفع ترجعها من التطبيق بعد المسح. لو مش عامل تصدير، هتضيع خلاص.',
      wipeWarn2: 'المسح ده بيمسح بيانات التطبيق بس. مش بيحميك من إن المتصفح نفسه يمسح التخزين، زي مسح بيانات الموقع أو وضع التصفح المتخفي.',
      wipePwLabel: 'اكتب كلمة السر عشان تأكد',
      wipeConfirm: 'امسح نهائيًا',
      wipeCancel: 'إلغاء',
      wipeWrong: 'كلمة السر غلط. البيانات زي ما هي.',
      wipeDone: 'البيانات اتمسحت.',
      archiveTitle: 'الأرشيف',
      archiveSub: 'افتح ملف تصدير واتفرج على الطلبة والريبورتات من غير ما تلمس بياناتك.',
      archiveBanner: 'قراءة فقط. الملف اللي بتفتحه بيتقري في الذاكرة وبس، ومش بيتكتب في المتصفح. لو عملت تحديث أو قفلت التاب، الأرشيف بيتشال.',
      archiveOpenBtn: 'افتح ملف JSON',
      archiveBrowseBtn: 'افتح الأرشيف',
      archiveEmpty: 'اختار ملف من جهازك، اسمه بيبدأ بـ ischool-reports-',
      archiveBad: 'الملف ده مش ملف تصدير من الأداة دي، أو إنه تلف.',
      archiveLoaded: 'اتفتح: {students} طالب · {reports} ريبورت · تصدير {date}',
      archiveClose: 'اقفل الأرشيف',
      archiveBack: 'رجوع للأرشيف',
      archiveNone: 'مفيش أرشيف مفتوح دلوقتي.',
      langLabel: 'اللغة',
      themeToLight: 'بدّل للوضع النهاري',
      themeToDark: 'بدّل للوضع الليلي',

      setupTitle: 'ريبورتات السيشن',
      setupSub: 'أداة توتر iSchool',
      setupLede: 'حوّل ملاحظاتك العربي بعد كل سيشن لريبورت إنجليزي كامل جاهز للصق في داشبورد iSchool، وفيدباك للطالب وأهله.',
      setupNameLabel: 'اسمك زي ما بيظهر في iSchool',
      setupNamePlaceholder: 'مثال: Nadeem Aboud',
      setupKeyLabel: 'مفتاح Gemini API',
      setupKeyHint: 'هات مفتاح مجاني من {link}. استخدم مفتاحك انت، والاستهلاك من حسابك.',
      setupKeyLink: 'Google AI Studio',
      setupNote: 'المفتاح وكل بياناتك بيتخزنوا في المتصفح ده بس على جهازك، ومش بيتبعتوا لأي مكان غير طلب Gemini نفسه.',
      setupStart: 'يلا نبدأ',
      setupTest: 'اختبر المفتاح',
      errName: 'اكتب اسمك زي ما بيظهر في iSchool.',
      errKey: 'المفتاح شكله مش كامل. الصق مفتاح Gemini كامل.',
      errPasteKey: 'الصق المفتاح الأول.',
      keyOk: 'المفتاح شغال ✓',
      working: 'جاري التوليد…',
      genElapsed: 'بيولّد الريبورت… {n} ثانية',
      genSlow: 'الطلب بيتأخر شوية، لسه مستني…',
      genCancel: 'إلغاء',
      genCancelled: 'اتلغى التوليد.',
      genErrorTitle: 'التوليد مكمّلش',
      genRetry: 'جرّب تاني',
      genDetail: 'التفاصيل التقنية',
      genHint: 'لو المشكلة اتكررت: جرّب موديل تاني من الإعدادات، أو راجع المفتاح، وابعت التفاصيل دي لو محتاج مساعدة.',
      genThinkingFallback: 'الموديل مش بيقبل إعداد التفكير، بجرب تاني من غيره…',
      genRetrying: 'الموديل مشغول، بحاول تاني ({n}/{of})…',
      genSwitchModel: 'لو الموديل ده مشغول، بدّله:',
      modelSaved: 'الموديل اتغير.',
      importBtn: 'استيراد صورة',
      importReading: 'بيقرأ الصورة…',
      importTitle: 'راجع الطلاب اللي اتقروا',
      importSub: 'من صورة {date} — {n} صف. عدّل أي حقل غلط قبل الحفظ.',
      importWarn: '{n} صف فيهم حاجة محتاجة مراجعة قبل الحفظ.',
      importEmpty: 'مفيش طلاب اتقروا من الصورة دي.',
      importAdd: 'أضف الطلاب',
      importNote: 'الاسم والـID هيتحفظوا زي ما هما هنا. الصورة بتتقري على جهازك، مش بتترفع لأي مكان ومش بتتخزن.',
      ocrLoading: 'بيحمّل محرك القراءة…',
      ocrProgress: 'بيقرأ الصورة… {n}%',
      ocrNoEngine: 'محرك القراءة مش محمّل. اعمل تحديث للصفحة وجرّب تاني.',
      ocrFailed: 'قراءة الصورة مكمّلتش. جرّب صورة أوضح، أو أضف الطلاب بإيدك.',
      importSwapped: 'الاسم والـID كانوا متبدلين — صلحتهم',
      importNoId: 'مفيش ID',
      importBadId: 'الـID مش على شكل S-123456',
      importNoName: 'مفيش اسم',
      importClean: 'تمام',
      importNone: 'مفيش صف كامل، اكتب الاسم والـID الأول.',
      importSaved: 'اتضاف {n} طالب.',
      importSavedSome: 'اتضاف {n} طالب، والباقي عدّى حد {max} في اليوم.',
      sessionDesc: 'وصف السيشن',
      descHint: 'اللي حصل فعلًا في السيشن.',
      descPlaceholder: 'اكتب اللي حصل في السيشن: الشرح النظري، البروجكت، الأسئلة، أي مشاكل، والوقت.',
      inheritBadge: 'متوارث',
      inheritNote: 'الطلاب هنا متوارثين من أسبوع {date}. أي تعديل بيفضل في الأسبوع ده لوحده.',
      inheritDetach: 'افصل الأسبوع',
      inheritDetached: 'الأسبوع ده مستقل — مش بيورث طلاب من أسبوع تاني.',
      inheritConfirm: 'هيشيل الطلاب المتوارثين من الأسبوع ده. الطلاب نفسهم وريبورتاتهم مش هيتأثروا. تكمل؟',
      inheritDone: 'الأسبوع بقى مستقل.',
      searchPlaceholder: 'دوّر باسم الطالب أو الـID',
      searchCount: '{n} طالب',
      searchNone: 'مفيش طالب بالاسم أو الـID ده.',
      scheduledTime: 'الوقت',
      language: 'اللغة',
      keyBad: 'المفتاح مش شغال. جرّب تاني.',

      weekTitle: 'الأسبوع',
      weekSub: 'اكتب ملاحظات كل سيشن بالعربي، ودوس توليد عشان يطلع الريبورت.',
      weekPrev: '→ السابق',
      weekNext: 'التالي ←',
      weekThis: 'الأسبوع الحالي',
      weekCurrent: 'الأسبوع الحالي',
      weekOther: 'أسبوع تاني',
      dayWork: 'يوم عمل',
      dayOff: 'أجازة',
      dayCount: '{n} / {max} طلاب',
      dayEmpty: 'مفيش طلاب اليوم. ضيف أول طالب وابدأ تكتب ملاحظاتك.',
      addStudent: '+ ضيف طالب',
      limitNote: 'اليوم كامل — الحد الأقصى {max} طلاب في اليوم.',
      studentName: 'اسم الطالب',
      studentIdOptional: 'كود الطالب (اختياري) S-123456',
      studentIdLabel: 'كود الطالب (S-123456)',
      lessonCode: 'L9',
      lectureNo: 'رقم المحاضرة',
      importNameId: 'اسم الطالب والـID',
      lessonTitle: 'عنوان الدرس',
      notesPlaceholder: 'اكتب كل اللي حصل في السيشن بالعربي: الريكاب، النظري، البروجكت، الأسئلة، الهوموورك، أي مشاكل، والوقت الزيادة…',
      statusDraft: 'مسودة',
      statusGenerated: 'متولّد',
      btnGenerate: 'توليد الريبورت',
      btnRegenerate: 'إعادة التوليد',
      btnOpenReport: 'فتح الريبورت',
      deleteEntry: 'حذف الطالب من اليوم',
      needNameNotes: 'اكتب اسم الطالب والملاحظات الأول',
      photoAdd: 'إضافة صورة',
      photoChange: 'تغيير الصورة',
      photoRemove: 'حذف الصورة',
      photoNote: 'الصورة بتتصغّر لأقصى 240 بكسل وبتتخزن جوه المتصفح ({kb} كيلوبايت).',
      photoBig: 'حجمها بعد الضغط {kb} كيلوبايت، وده كبير على التخزين المحلي. صورة أصغر هتكون أأمن.',
      photoBad: 'الملف ده مش صورة.',
      photoErr: 'مش قادر أقرا الصورة دي. جرّب صورة تانية.',
      photoRemoved: 'الصورة اتشالت.',
      coverTitle: 'سيشنات كوفر',
      coverBadge: 'كفر',
      coverSub: 'سيشن خارج الجدول. بيتسجل بتاريخه الحقيقي، ومش بيتحسب على اليوم في الأسبوع.',
      coverCount: '{n} سيشن',
      stAttended: 'حضر',
      stAbsent: 'غايب',
      stFrozen: 'متجمّدة',
      markAbsent: 'الطالب غايب',
      markFrozen: 'freeze للسيشن',
      markUndo: 'تراجع',
      markAbsentOn: 'متسجل غياب ✓',
      markFrozenOn: 'متسجلة تجميد ✓',
      genOffNote: 'التوليد مقفول للسيشن دي. هي متسجلة غياب أو تجميد، فمفيش ريبورت مطلوب. دوس تراجع لو عايز ترجع تولّد عادي.',
      addConfirm: 'إضافة',
      cancel: 'إلغاء',
      sessionDate: 'تاريخ السيشن',
      backToWeek: 'رجوع للأسبوع',
      sessionNotes: 'ملاحظات السيشن',
      deleteStudent: 'حذف الطالب',
      delTitle: 'حذف الطالب نهائيًا',
      delWarn: 'هيتشال مع الطالب كل سيشناته وريبورتاته من المتصفح ده، ومش هينفع ترجعهم من التطبيق.',
      delConfirm: 'احذف الطالب',
      delDone: 'الطالب اتحذف.',
      toastSessionOff: 'السيشن متسجلة غياب أو تجميد، فمفيش توليد.',
      attendanceTitle: 'الحضور',
      attSummary: '{missed} غياب أو تجميد من {total} سيشن',
      attRecurring: 'آخر {run} سيشن متسجلين غياب أو تجميد',
      attClean: 'مفيش غياب متكرر.',
      attLast: 'آخر سيشن: {date}',
      openSession: 'افتح السيشن',
      sessionsEmpty: 'مفيش سيشنات لسه.',
      toastDayFull: 'اليوم كامل — {max} طلاب بالكتير',
      confirmDelete: 'تحذف الطالب من اليوم؟',
      confirmDeleteReport: 'تحذف الطالب من اليوم؟ الريبورت المتولّد هيفضل محفوظ في ملف الطالب.',

      studentsTitle: 'الطلاب',
      studentsSub: 'كل طالب وملفه: السيشنز القديمة والتقدّم والمزاج والشكاوى المتكررة.',
      noStudents: 'لسه مفيش طلاب. أول ما تولّد ريبورت من الأسبوع، الطالب هيظهر هنا بملفه وداشبورده.',
      sessionCount: '{n} سيشن',
      lastSession: 'آخر سيشن {date}',
      openProfile: 'افتح الملف والداشبورد',

      settingsTitle: 'الإعدادات',
      settingsSub: 'اسمك والمفتاح والموديل. كله متخزن على الجهاز ده.',
      settingsNameLabel: 'اسمك زي ما بيظهر في iSchool',
      settingsKeyLabel: 'مفتاح Gemini API',
      settingsKeyHint: 'المفتاح بيتخزن في المتصفح ده بس. تقدر تغيّره في أي وقت من {link}.',
      modelLabel: 'الموديل',
      modelHint: 'كلهم على الخطة المجانية. لو واحد خلصت حصته، جرّب التاني.',
      save: 'حفظ',
      saved: 'اتحفظ ✓',
      storageWarn: '⚠️ المتصفح مش سامح بالتخزين المحلي هنا، فأي حاجة تكتبها هتضيع لما تقفل الصفحة. جرّب متصفح تاني أو افتحها من GitHub Pages.',

      copy: 'نسخ',
      copied: 'اتنسخ ✓',
      copyAll: 'نسخ الريبورت كله',
      copyAllDone: 'الريبورت كله اتنسخ ✓',

      fillModeLabel: 'طريقة عرض الريبورت',
      fillModeAll: 'الريبورت كله',
      fillModeCells: 'خلية خلية',
      fillHint: 'دوس Enter ينسخ الخلية المعلّمة وينقلك للي بعدها · الأسهم للتنقل',
      fillProgress: 'خلية {n} من {total}',
      fillNext: 'كمّل',
      fillSkip: 'تخطي',
      fillCopyNext: 'انسخ وكمّل',
      fillInstrTicks: 'في الداشبورد علّم على الصناديق الخضرا بس، وسيب الرمادي فاضي.',
      fillInstrTicked: 'علّم على الصندوق ده في الداشبورد، وبعدها الصق التعليق في المربع اللي هيظهر تحته.',
      fillInstrUnticked: 'سيب الصندوق فاضي ومفيش تعليق. متلصقش حاجة هنا، وكمّل للخلية اللي بعدها.',
      fillStarsNote: 'نجوم المهارات الأربعة بتتحدد من الفورم نفسه، مش من الريبورت.',
      studentProfile: 'ملف الطالب',
      weekLink: 'الأسبوع',
      feedbackTitle: 'فيدباك الطالب والأهل',
      reflectionTitle: 'Session Reflection',
      tickedCount: '{n} من {total} معلّمين',
      tickNote: 'الأخضر = علّم عليه في الفورم. الرمادي = سيبها فاضية.',
      generalCommentTitle: 'General Comment',
      studentReflectionTitle: 'Student Reflection',
      studentReflectionNote: 'درجة + سبب لكل خانة',
      issuesTitle: 'Session Issues',
      issuesNote: 'علّم بس على اللي حصل فعلًا',
      joinedLateTitle: 'Student Joined Late By (Minutes)',
      issuesCommentTitle: 'General Comment — مشاكل السيشن',
      editNotes: 'تعديل وصف السيشن وإعادة التوليد',
      regen: 'إعادة التوليد',
      regenNote: 'هيحدّث نفس الريبورت بنفس التاريخ والدرس.',
      tickedTag: 'معلّم',
      untickedTag: 'بدون تعليم',
      reportMissing: 'الريبورت ده مش موجود. يمكن اتمسح من جهازك.',
      toastGenerated: 'الريبورت جاهز ✓',
      toastUpdated: 'اتحدّث الريبورت ✓',
      toastErr: 'حصل خطأ غير متوقع. جرّب تاني.',
      toastWriteName: 'اكتب اسم الطالب الأول',
      toastWriteNotes: 'اكتب ملاحظات السيشن الأول',
      toastNotesShort: 'الملاحظات قصيرة أوي',
      toastAddKey: 'ضيف مفتاح Gemini من الإعدادات',

      progressTitle: 'التقدّم مع الوقت',
      dateLabel: 'التاريخ',
      lessonLabel: 'الدرس',
      theory: 'النظري',
      project: 'البروجيكت',
      moodTitle: 'الحالة والطاقة',
      moodComfortable: 'مرتاح',
      moodNeutral: 'نص نص',
      moodTired: 'متعب',
      noData: 'لسه مفيش بيانات.',
      noDataYet: 'لسه مفيش قراءة.',
      strengthsTitle: 'أقوى النقاط',
      weaknessesTitle: 'أضعف النقاط',
      complaintsTitle: 'شكاوى متكررة',
      notEnough: 'لسه مفيش بيانات كفاية.',
      noWeak: 'مفيش نقاط ضعف متكررة.',
      noComplaints: 'مفيش شكاوى متكررة.',
      advicePrefix: 'نشتغل على إيه: ',
      sessionsTitle: 'كل السيشنز',
      newestFirst: 'الأحدث الأول',
      open: 'فتح',
      noSessions: 'لسه مفيش سيشنز متولّدة للطالب ده.',
      allStudents: 'كل الطلاب',
      studentMissing: 'الطالب ده مش موجود.',
      sessionsLabel: 'سيشن',
      comfortSplit: 'مرتاح: {a} · نص نص: {b} · متعب: {c}'
    },
    en: {
      appTitle: 'Session Reports',
      appSub: 'iSchool tutor tool',
      navWeek: 'Week',
      navStudents: 'Students',
      navSettings: 'Settings',
      navArchive: 'Archive',
      setupPwLabel: 'Password for this tool',
      setupPwHint: 'At least 6 characters. Stored as a hash only, never sent anywhere, and required before the data can be wiped.',
      setupPwConfirm: 'Confirm the password',
      errPwShort: 'The password needs at least 6 characters.',
      errPwMismatch: 'The two passwords do not match.',
      errPwWrong: 'Wrong password.',
      errGeneric: 'Something went wrong. Try again.',
      pwTitle: 'Change the password',
      pwCurrent: 'Current password',
      pwNew: 'New password',
      pwSave: 'Change the password',
      pwSaved: 'Password changed ✓',
      dataTitle: 'Your data',
      dataSub: 'Everything lives in this browser on this device. The export file is the only backup.',
      exportBtn: 'Export all data (JSON)',
      exportDone: 'File downloaded ✓',
      wipeTitle: 'Delete all data',
      wipeSub: 'Removes every student, session and report from this browser.',
      wipeBtn: 'Delete everything',
      wipeModalTitle: 'Delete all data permanently',
      wipeWarn1: 'This cannot be recovered from the app once it is deleted. If you have not exported a file, the reports are gone.',
      wipeWarn2: 'This only clears the app data. It does not protect you from the browser clearing its own storage, such as clearing site data or private browsing.',
      wipePwLabel: 'Type the password to confirm',
      wipeConfirm: 'Delete permanently',
      wipeCancel: 'Cancel',
      wipeWrong: 'Wrong password. Nothing was deleted.',
      wipeDone: 'All data deleted.',
      archiveTitle: 'Archive',
      archiveSub: 'Open an export file and browse the students and reports without touching your data.',
      archiveBanner: 'Read only. The file is read into memory and never written to the browser. Reloading or closing the tab clears it.',
      archiveOpenBtn: 'Open a JSON file',
      archiveBrowseBtn: 'Open the archive',
      archiveEmpty: 'Pick a file from your device, its name starts with ischool-reports-',
      archiveBad: 'This is not an export file from this app, or it is damaged.',
      archiveLoaded: 'Opened: {students} students · {reports} reports · exported {date}',
      archiveClose: 'Close the archive',
      archiveBack: 'Back to the archive',
      archiveNone: 'No archive is open right now.',
      langLabel: 'Language',
      themeToLight: 'Switch to light theme',
      themeToDark: 'Switch to dark theme',

      setupTitle: 'Session Reports',
      setupSub: 'iSchool tutor tool',
      setupLede: 'Turn your rough Arabic notes after every session into a complete English report, ready to paste into the iSchool dashboard, plus feedback for the student and their parents.',
      setupNameLabel: 'Your name as it appears in iSchool',
      setupNamePlaceholder: 'e.g. Nadeem Aboud',
      setupKeyLabel: 'Gemini API key',
      setupKeyHint: 'Get a free key from {link}. Use your own key; usage is billed to your account.',
      setupKeyLink: 'Google AI Studio',
      setupNote: 'The key and all your data are stored in this browser on this device only. Nothing is sent anywhere except the Gemini request itself.',
      setupStart: 'Get started',
      setupTest: 'Test key',
      errName: 'Enter your name as it appears in iSchool.',
      errKey: 'That key looks incomplete. Paste the full Gemini key.',
      errPasteKey: 'Paste the key first.',
      keyOk: 'Key works ✓',
      working: 'Generating…',
      genElapsed: 'Generating the report… {n}s',
      genSlow: 'This is taking a while, still waiting…',
      genCancel: 'Cancel',
      genCancelled: 'Generation cancelled.',
      genErrorTitle: 'Generation did not finish',
      genRetry: 'Try again',
      genDetail: 'Technical detail',
      genHint: 'If it keeps happening: switch model in Settings, check the key, and send this detail if you need help.',
      genThinkingFallback: 'This model refused the thinking setting, retrying without it…',
      genRetrying: 'The model is busy, retrying ({n}/{of})…',
      genSwitchModel: 'If this model is busy, switch it:',
      modelSaved: 'Model changed.',
      importBtn: 'Import screenshot',
      importReading: 'Reading the screenshot…',
      importTitle: 'Check the students that were read',
      importSub: 'From the {date} screenshot — {n} rows. Fix any field before saving.',
      importWarn: '{n} rows need a look before saving.',
      importEmpty: 'No students were read from this screenshot.',
      importAdd: 'Add the students',
      importNote: 'The name and ID are saved exactly as they are here. The screenshot is read on your own device: it is not uploaded anywhere and not stored.',
      ocrLoading: 'Loading the reading engine…',
      ocrProgress: 'Reading the screenshot… {n}%',
      ocrNoEngine: 'The reading engine is not loaded. Refresh the page and try again.',
      ocrFailed: 'Reading the screenshot did not finish. Try a clearer image, or add the students by hand.',
      importSwapped: 'Name and ID were swapped — fixed',
      importNoId: 'No ID',
      importBadId: 'The ID is not in the S-123456 form',
      importNoName: 'No name',
      importClean: 'Clear',
      importNone: 'No complete row yet. Write the name and the ID first.',
      importSaved: 'Added {n} students.',
      importSavedSome: 'Added {n} students; the rest went past the {max}-a-day limit.',
      sessionDesc: 'Session description',
      descHint: 'What actually happened in the session.',
      descPlaceholder: 'What happened in the session: the theory, the project, questions, any problems, and the time.',
      inheritBadge: 'Inherited',
      inheritNote: 'These students are inherited from the week of {date}. Edits stay in this week only.',
      inheritDetach: 'Detach this week',
      inheritDetached: 'This week stands on its own — it inherits nothing.',
      inheritConfirm: 'This removes the inherited students from this week. The students themselves and their reports are not touched. Continue?',
      inheritDone: 'This week now stands on its own.',
      searchPlaceholder: 'Search by student name or ID',
      searchCount: '{n} students',
      searchNone: 'No student matches that name or ID.',
      scheduledTime: 'Time',
      language: 'Language',
      keyBad: 'Key does not work. Try again.',

      weekTitle: 'Week',
      weekSub: 'Write each session\'s notes in Arabic, then hit Generate for the report.',
      weekPrev: '← Previous',
      weekNext: 'Next →',
      weekThis: 'This week',
      weekCurrent: 'This week',
      weekOther: 'Another week',
      dayWork: 'Work day',
      dayOff: 'Day off',
      dayCount: '{n} / {max} students',
      dayEmpty: 'No students today. Add the first one and start writing your notes.',
      addStudent: '+ Add student',
      limitNote: 'Day is full — {max} students per day maximum.',
      studentName: 'Student name',
      studentIdOptional: 'Student ID (optional) S-123456',
      studentIdLabel: 'Student ID (S-123456)',
      lessonCode: 'L9',
      lectureNo: 'Lecture number',
      importNameId: 'Student name and ID',
      lessonTitle: 'Lesson title',
      notesPlaceholder: 'Write everything that happened in the session, in Arabic: recap, theory, project, Q&A, homework, any issues, overtime…',
      statusDraft: 'Draft',
      statusGenerated: 'Generated',
      btnGenerate: 'Generate report',
      btnRegenerate: 'Regenerate',
      btnOpenReport: 'Open report',
      deleteEntry: 'Remove student from day',
      needNameNotes: 'Write the student name and notes first',
      photoAdd: 'Add a photo',
      photoChange: 'Change the photo',
      photoRemove: 'Remove the photo',
      photoNote: 'The photo is scaled to 240px on its longest side and stored in this browser ({kb} KB).',
      photoBig: 'After compression it is {kb} KB, which is large for local storage. A smaller photo is safer.',
      photoBad: 'That file is not an image.',
      photoErr: 'This image could not be read. Try another one.',
      photoRemoved: 'Photo removed.',
      coverTitle: 'Cover sessions',
      coverBadge: 'Cover',
      coverSub: 'Outside the schedule. Recorded on the real date it happened, and it does not count towards that day in the week.',
      coverCount: '{n} sessions',
      stAttended: 'Attended',
      stAbsent: 'Absent',
      stFrozen: 'Frozen',
      markAbsent: 'Student absent',
      markFrozen: 'Freeze the session',
      markUndo: 'Undo',
      markAbsentOn: 'Marked absent ✓',
      markFrozenOn: 'Marked frozen ✓',
      genOffNote: 'Generation is off for this session. It is recorded as absent or frozen, so no report is expected. Press Undo above to generate normally.',
      addConfirm: 'Add',
      cancel: 'Cancel',
      sessionDate: 'Session date',
      backToWeek: 'Back to the week',
      sessionNotes: 'Session notes',
      deleteStudent: 'Delete the student',
      delTitle: 'Delete the student permanently',
      delWarn: 'Every session and report for this student is removed from this browser, and the app cannot bring them back.',
      delConfirm: 'Delete the student',
      delDone: 'Student deleted.',
      toastSessionOff: 'This session is marked absent or frozen, so there is no generation.',
      attendanceTitle: 'Attendance',
      attSummary: '{missed} absent or frozen out of {total} sessions',
      attRecurring: 'The last {run} sessions were absent or frozen',
      attClean: 'No recurring absence.',
      attLast: 'Last session: {date}',
      openSession: 'Open the session',
      sessionsEmpty: 'No sessions yet.',
      toastDayFull: 'Day is full — {max} students maximum',
      confirmDelete: 'Remove this student from the day?',
      confirmDeleteReport: 'Remove this student from the day? The generated report stays saved in the student file.',

      studentsTitle: 'Students',
      studentsSub: 'Every student and their file: past sessions, progress, mood and recurring complaints.',
      noStudents: 'No students yet. As soon as you generate a report from the week, the student shows up here with their file and dashboard.',
      sessionCount: '{n} sessions',
      lastSession: 'last session {date}',
      openProfile: 'Open file and dashboard',

      settingsTitle: 'Settings',
      settingsSub: 'Your name, key and model. All stored on this device.',
      settingsNameLabel: 'Your name as it appears in iSchool',
      settingsKeyLabel: 'Gemini API key',
      settingsKeyHint: 'The key is stored in this browser only. You can change it any time from {link}.',
      modelLabel: 'Model',
      modelHint: 'All of them are on the free tier. If one runs out of quota, try another.',
      save: 'Save',
      saved: 'Saved ✓',
      storageWarn: '⚠️ This browser is not allowing local storage here, so anything you type is lost when you close the page. Try another browser, or open the app from GitHub Pages.',

      copy: 'Copy',
      copied: 'Copied ✓',
      copyAll: 'Copy the whole report',
      copyAllDone: 'Whole report copied ✓',

      fillModeLabel: 'Report view',
      fillModeAll: 'Whole report',
      fillModeCells: 'Cell by cell',
      fillHint: 'Enter copies the highlighted cell and moves to the next one · arrows move',
      fillProgress: 'Cell {n} of {total}',
      fillNext: 'Next',
      fillSkip: 'Skip',
      fillCopyNext: 'Copy & next',
      fillInstrTicks: 'In the dashboard tick only the green boxes and leave the grey ones empty.',
      fillInstrTicked: 'Tick this box in the dashboard, then paste the comment into the box that appears under it.',
      fillInstrUnticked: 'Leave this box empty and skip the comment. There is nothing to paste here, so move to the next cell.',
      fillStarsNote: 'The four skill ratings are set on the form itself, not from the report.',
      studentProfile: 'Student file',
      weekLink: 'Week',
      feedbackTitle: 'Student & parent feedback',
      reflectionTitle: 'Session Reflection',
      tickedCount: '{n} of {total} ticked',
      tickNote: 'Green = tick it on the form. Grey = leave it empty.',
      generalCommentTitle: 'General Comment',
      studentReflectionTitle: 'Student Reflection',
      studentReflectionNote: 'Grade plus reason for every row',
      issuesTitle: 'Session Issues',
      issuesNote: 'Tick only what actually happened',
      joinedLateTitle: 'Student Joined Late By (Minutes)',
      issuesCommentTitle: 'General Comment — session issues',
      editNotes: 'Edit the session description and regenerate',
      regen: 'Regenerate',
      regenNote: 'Updates the same report, same date and lesson.',
      tickedTag: 'Ticked',
      untickedTag: 'Not ticked',
      reportMissing: 'This report does not exist. It may have been deleted on this device.',
      toastGenerated: 'Report ready ✓',
      toastUpdated: 'Report updated ✓',
      toastErr: 'Something went wrong. Try again.',
      toastWriteName: 'Write the student name first',
      toastWriteNotes: 'Write the session notes first',
      toastNotesShort: 'The notes are too short',
      toastAddKey: 'Add your Gemini key in Settings',

      progressTitle: 'Progress over time',
      dateLabel: 'Date',
      lessonLabel: 'Lesson',
      theory: 'Theory',
      project: 'Project',
      moodTitle: 'Comfort and energy',
      moodComfortable: 'Comfortable',
      moodNeutral: 'Neutral',
      moodTired: 'Tired',
      noData: 'No data yet.',
      noDataYet: 'No read yet.',
      strengthsTitle: 'Top strengths',
      weaknessesTitle: 'Top weaknesses',
      complaintsTitle: 'Recurring complaints',
      notEnough: 'Not enough data yet.',
      noWeak: 'No recurring weaknesses.',
      noComplaints: 'No recurring complaints.',
      advicePrefix: 'What to work on: ',
      sessionsTitle: 'All sessions',
      newestFirst: 'Newest first',
      open: 'Open',
      noSessions: 'No generated sessions for this student yet.',
      allStudents: 'All students',
      studentMissing: 'This student does not exist.',
      sessionsLabel: 'sessions',
      comfortSplit: 'Comfortable: {a} · Neutral: {b} · Tired: {c}'
    }
  };

  var VOCAB = {
    ar: {
      strengths: {
        fast_learner: 'تعلّم سريع', strong_recall: 'ريكاب قوي', great_qa: 'أسئلة وأجوبة ممتازة',
        independent_coding: 'برمجة مستقلة', clean_code: 'كود منظم', problem_solving: 'حل مشكلات',
        focus: 'تركيز عالي', good_presentation: 'عرض تقديمي جيد', creativity: 'إبداع'
      },
      weaknesses: {
        needs_hints: 'محتاج تلميحات', homework_pending: 'هوموورك ناقص', theory_gaps: 'فجوات في النظري',
        debugging_slow: 'بطء في الـ debugging', presentation_weak: 'العرض محتاج تقوية', distracted: 'تشتت',
        late_start: 'بداية متأخرة', project_incomplete: 'بروجيكت ناقص', low_energy: 'طاقة منخفضة'
      },
      complaints: {
        homework_not_done: 'هوموورك متعملش', joined_late: 'دخل متأخر', hints_in_recap: 'تلميحات في الريكاب',
        overtime_used: 'وقت إضافي', technical_issue: 'مشكلة تقنية', project_incomplete: 'بروجيكت مكتملش',
        theory_incomplete: 'نظري مكتملش', no_presentation: 'مفيش عرض تقديمي'
      }
    },
    en: {
      strengths: {
        fast_learner: 'Fast learner', strong_recall: 'Strong recall', great_qa: 'Great Q&A',
        independent_coding: 'Independent coder', clean_code: 'Clean code', problem_solving: 'Problem solving',
        focus: 'Strong focus', good_presentation: 'Good presentation', creativity: 'Creativity'
      },
      weaknesses: {
        needs_hints: 'Needs hints', homework_pending: 'Homework pending', theory_gaps: 'Theory gaps',
        debugging_slow: 'Slow debugging', presentation_weak: 'Presentation needs work', distracted: 'Easily distracted',
        late_start: 'Slow start', project_incomplete: 'Project incomplete', low_energy: 'Low energy'
      },
      complaints: {
        homework_not_done: 'Homework not done', joined_late: 'Joined late', hints_in_recap: 'Hints in recap',
        overtime_used: 'Overtime used', technical_issue: 'Technical issue', project_incomplete: 'Project incomplete',
        theory_incomplete: 'Theory incomplete', no_presentation: 'No presentation'
      }
    }
  };

  var ADVICE = {
    ar: {
      needs_hints: 'خليه يحاول لوحده الأول قبل التلميح، واسأله سؤال توجيهي بدل ما تديله الإجابة.',
      homework_pending: 'اتفق على وقت ثابت للهوموورك وتابع الرفع على الداشبورد قبل السيشن الجاية.',
      theory_gaps: 'ابدأ السيشن الجاية بريكاب قصير على النقط اللي اتلخبط فيها.',
      debugging_slow: 'خصص 5 دقايق في آخر كل سيشن لتدريب على قراءة رسائل الخطأ.',
      presentation_weak: 'اطلب منه يعرض 3 دقايق في آخر السيشن الجاي عن البروجيكت.',
      distracted: 'قسّم السيشن لمهام قصيرة، ومكافأة بسيطة بعد كل مهمة.',
      late_start: 'ذكّره بموعد السيشن قبلها بساعة، وابدأ بمهمة سريعة عشان يخش في الجو.',
      project_incomplete: 'راجع معاه خطوات البروجيكت الناقصة في أول 10 دقايق.',
      low_energy: 'ابدأ بلعبة أو تمرين تفاعلي سريع، وقسّم الشرح لفترات أقصر.'
    },
    en: {
      needs_hints: 'Let him try alone before hinting, and ask a guiding question instead of giving the answer.',
      homework_pending: 'Fix a homework slot and check the dashboard upload before the next session.',
      theory_gaps: 'Open the next session with a short recap of the points that got mixed up.',
      debugging_slow: 'Spend 5 minutes at the end of each session reading error messages together.',
      presentation_weak: 'Ask for a 3-minute project presentation at the end of the next session.',
      distracted: 'Split the session into short tasks with a small reward after each one.',
      late_start: 'Remind him an hour before the session, and start with a quick task to settle in.',
      project_incomplete: 'Walk through the missing project steps in the first 10 minutes.',
      low_energy: 'Start with a quick interactive game or exercise, and keep explanations shorter.'
    }
  };

  var DAYS = {
    ar: ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'],
    en: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  };

  var lang = 'ar';
  try {
    var saved = localStorage.getItem('ischool_lang');
    if (saved === 'ar' || saved === 'en') lang = saved;
  } catch (e) { /* ignore */ }

  function t(key, vars) {
    var s = (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.ar[key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = s.split('{' + k + '}').join(vars[k]);
      });
    }
    return s;
  }

  function applyDir() {
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
  }

  function setLang(l) {
    if (l !== 'ar' && l !== 'en') return;
    lang = l;
    try { localStorage.setItem('ischool_lang', l); } catch (e) { /* ignore */ }
    applyDir();
  }

  function dayName(d) { return DAYS[lang][(d.getDay() + 1) % 7]; }

  function formatDay(d) {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long' }).format(d);
    } catch (e) {
      return d.getDate() + '/' + (d.getMonth() + 1);
    }
  }

  function formatFull(d) { return dayName(d) + ' ' + formatDay(d); }

  function formatLong(d) {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      }).format(d);
    } catch (e) {
      return dayName(d) + ' ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
    }
  }

  function formatRange(a, b) { return formatDay(a) + ' – ' + formatDay(b); }

  function toggle() {
    function btn(code, label) {
      return '<button type="button" class="lang-btn' + (lang === code ? ' on' : '') + '" data-action="set-lang" data-lang="' + code + '">' + label + '</button>';
    }
    return '<span class="lang-switch" role="group" aria-label="' + t('langLabel') + '">' + btn('ar', 'AR') + btn('en', 'EN') + '</span>';
  }

  var THEME_KEY = 'ischool_theme';

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function setTheme(theme) {
    if (theme !== 'dark' && theme !== 'light') return;
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
  }

  var SUN = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 2.2v2M10 15.8v2M2.2 10h2M15.8 10h2M4.5 4.5l1.4 1.4M14.1 14.1l1.4 1.4M15.5 4.5l-1.4 1.4M5.9 14.1l-1.4 1.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  var MOON = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M15.5 12.3A6.6 6.6 0 0 1 7.7 4.5a6.6 6.6 0 1 0 7.8 7.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  function themeToggle() {
    var dark = getTheme() === 'dark';
    return '<button type="button" class="theme-btn" data-action="set-theme" aria-label="' + t(dark ? 'themeToLight' : 'themeToDark') + '" title="' + t(dark ? 'themeToLight' : 'themeToDark') + '">' + (dark ? SUN : MOON) + '</button>';
  }

  applyDir();

  if (window.Store) {
    Store.dayName = dayName;
    Store.formatDay = formatDay;
    Store.formatFull = formatFull;
    Store.formatRange = formatRange;
    Store.formatLong = formatLong;
  }

  window.I18N = {
    t: t,
    setLang: setLang,
    getLang: function () { return lang; },
    vocab: function (group) { return (VOCAB[lang] && VOCAB[lang][group]) || VOCAB.ar[group]; },
    adviceFor: function (key) { return (ADVICE[lang] && ADVICE[lang][key]) || ''; },
    dayName: dayName,
    formatDay: formatDay,
    formatFull: formatFull,
    formatRange: formatRange,
    formatLong: formatLong,
    toggle: toggle,
    themeToggle: themeToggle,
    getTheme: getTheme,
    setTheme: setTheme
  };
})();
