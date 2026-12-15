/* gemini.js — التوليد عبر Gemini API من المتصفح، بمفتاح التوتر نفسه */
(function () {
  'use strict';

  var BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
  /* حد أقصى صارم لأي محاولة توليد. بعد كده بنقطع الطلب وبنقول للمستخدم إيه اللي حصل. */
  var TIMEOUT_MS = 90000;
  var timeoutMs = TIMEOUT_MS;
  var TOTAL_MS = 180000;
  var totalMs = TOTAL_MS;
  var RETRY_ATTEMPTS = 3;
  var RETRY_WAITS = [1500, 4000];
  var SLOW_AFTER_MS = 25000;
  var activeCtrl = null;
  var abortedByUser = false;

  var MODELS = [
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', note: 'الأحدث والأدق — الموصى به', noteEn: 'Newest and most accurate — recommended' },
    { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash', note: 'الجيل السابق', noteEn: 'Previous generation' },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', note: 'أسرع وأوفر في الاستخدام', noteEn: 'Faster and cheaper' }
  ];

  var STRENGTHS = ['fast_learner', 'strong_recall', 'great_qa', 'independent_coding', 'clean_code', 'problem_solving', 'focus', 'good_presentation', 'creativity'];
  var WEAKNESSES = ['needs_hints', 'homework_pending', 'theory_gaps', 'debugging_slow', 'presentation_weak', 'distracted', 'late_start', 'project_incomplete', 'low_energy'];
  var COMPLAINTS = ['homework_not_done', 'joined_late', 'hints_in_recap', 'overtime_used', 'technical_issue', 'project_incomplete', 'theory_incomplete', 'no_presentation'];

  var SCHEMA = {
    type: 'OBJECT',
    properties: {
      feedback: {
        type: 'STRING',
        description: 'One English paragraph, 110-170 words, for the student and parents, second person, in the tutor house style, ending with "Your critical mission:". It states plainly whether the project was finished or how much of it was done. Percentages only when the notes give them or state the part was fully finished.'
      },
      sessionReflection: {
        type: 'OBJECT',
        description: 'Which Session Reflection boxes to tick on the iSchool dashboard. Every box is false unless the notes describe that activity actually happening in this session. Never infer one box from another.',
        properties: {
          taskReview: { type: 'BOOLEAN', description: 'Task review: the previous homework task was looked at together.' },
          theoreticalPart: { type: 'BOOLEAN', description: 'Theoretical part: theory was explained.' },
          studentProjectImplementation: { type: 'BOOLEAN', description: 'Student project implementation: the student built the project in the lab.' },
          qaPart: { type: 'BOOLEAN', description: 'Q&A part: questions were asked and answered.' },
          recapPart: { type: 'BOOLEAN', description: 'Recap part: previous content was recapped.' },
          explainProjectPart: { type: 'BOOLEAN', description: 'Explain the project part: true whenever the session reached the project at all - the project was explained, or any work on it started, finished or not. False only when the session never reached the practical or project part.' },
          studentPresentation: { type: 'BOOLEAN', description: 'Student presentation performing: the student actually presented.' }
        },
        required: ['taskReview', 'theoreticalPart', 'studentProjectImplementation', 'qaPart', 'recapPart', 'explainProjectPart', 'studentPresentation']
      },
      generalComment: {
        type: 'STRING',
        description: 'Neutral English record of the session, 70-120 words, split into labelled parts: "Recap & Homework: ... Lesson <n> & Practical Lab: ...". No emoji, no "you", no sentence reused from the feedback.'
      },
      studentReflection: {
        type: 'ARRAY',
        description: 'Exactly 6 items, one per fixed Student Reflection row, in this order: taskFinishing, previousContent, theoreticalPart, sessionProject, presentation, qa.',
        items: {
          type: 'OBJECT',
          properties: {
            key: { type: 'STRING', enum: ['taskFinishing', 'previousContent', 'theoreticalPart', 'sessionProject', 'presentation', 'qa'] },
            ticked: { type: 'BOOLEAN', description: 'True only when the notes show a real finding for this row.' },
            comment: { type: 'STRING', description: 'Grade followed by the reason, 1-2 sentences. The grade must match the notes, and no percentage the notes do not give.' }
          },
          required: ['key', 'ticked', 'comment'],
          propertyOrdering: ['key', 'ticked', 'comment']
        }
      },
      sessionIssues: {
        type: 'ARRAY',
        description: 'Exactly 7 items, one per fixed Session Issues row, in this order: system, technical, curriculum, sessionTime, setup, studentSide, joiningTime.',
        items: {
          type: 'OBJECT',
          properties: {
            key: { type: 'STRING', enum: ['system', 'technical', 'curriculum', 'sessionTime', 'setup', 'studentSide', 'joiningTime'] },
            ticked: { type: 'BOOLEAN', description: 'True only when this issue really happened in the session. A row whose text is "None.", "Punctual." or "N/A (Not reported for this session)." is false.' },
            comment: { type: 'STRING', description: 'Short comment in the fixed style ("None. ...", "Punctual.", "<n> Minutes Utilized. ...").' }
          },
          required: ['key', 'ticked', 'comment'],
          propertyOrdering: ['key', 'ticked', 'comment']
        }
      },
      joinedLateMinutes: { type: 'INTEGER', description: 'Minutes the student joined late, as stated in the notes. 0 when the student was on time or the notes do not mention it.' },
      issuesSummary: {
        type: 'STRING',
        description: 'One short neutral English paragraph, 40-80 words, for the bottom General Comment: problems only, no emoji, no labels, and no sentence reused from the feedback, the general comment or the per-item comments.'
      },
      metrics: {
        type: 'OBJECT',
        description: 'Structured facts used later for the per-student dashboard. Every value must match the prose and the notes. Never invent numbers.',
        properties: {
          theoryCompletion: { type: 'INTEGER', nullable: true, description: 'Theory completion 0-100 as the notes state it, 100 when the notes say the theory was finished in full without a number, null when the notes give neither.' },
          projectCompletion: { type: 'INTEGER', nullable: true, description: 'Practical lab / project completion 0-100 as the notes state it, 100 when the notes say the project was finished in full without a number, null when the notes give neither.' },
          overtimeMinutes: { type: 'INTEGER', nullable: true, description: 'Overtime minutes used, or null when none were used or mentioned.' },
          homeworkDone: { type: 'BOOLEAN', nullable: true, description: 'true only when the notes say the homework was done or reviewed, false when they say it was not done or was pending, null when the notes never mention homework.' },
          comfort: { type: 'STRING', enum: ['comfortable', 'neutral', 'tired'], description: 'How comfortable and energetic the student seemed.' },
          comfortReason: { type: 'STRING', description: 'One English sentence giving the reason for the comfort read.' },
          strengths: { type: 'ARRAY', items: { type: 'STRING', enum: STRENGTHS } },
          weaknesses: { type: 'ARRAY', items: { type: 'STRING', enum: WEAKNESSES } },
          complaints: { type: 'ARRAY', items: { type: 'STRING', enum: COMPLAINTS } }
        },
        required: ['theoryCompletion', 'projectCompletion', 'overtimeMinutes', 'homeworkDone', 'comfort', 'comfortReason', 'strengths', 'weaknesses', 'complaints']
      }
    },
    required: ['feedback', 'sessionReflection', 'generalComment', 'studentReflection', 'sessionIssues', 'joinedLateMinutes', 'issuesSummary', 'metrics']
  };

  var SYSTEM_PROMPT = [
    "You write session reports for iSchool, a coding academy for kids and teens. A tutor pastes rough Egyptian-Arabic notes about one session with one student. You turn those notes into the exact English fields the iSchool dashboard asks for, in the tutor's own house style.",
    "",
    "SOURCE OF TRUTH",
    "The only facts you may use are the tutor's notes and the session context lines that come with them (student name, student ID, lesson code, lesson title, date). Everything else is unknown, and unknown things stay unsaid.",
    "- Stated: the notes say it. Use it as written.",
    "- Implied: the notes describe it in other words. Say it in plain words, without adding a number, a name or a detail the notes did not give.",
    "- Unknown: the notes are silent. Leave it out. Do not guess it, do not soften a guess into vague praise, and do not carry it over from an earlier session.",
    "Every percentage, minute count, quantity, and every name of a library, model, tool, platform or project must appear in the notes or in the session context. Only a number the notes actually state may appear in a text field. When the notes say a part was finished in full but give no percentage, say that in words and write no number: \"we completed the full theory\", never \"we achieved 100% theory completion\". Never round a stated number up, and never turn a vague quantity (\"most of it\", \"almost done\") into a percentage. The one place a derived 100 is allowed is metrics.theoryCompletion or metrics.projectCompletion, because 100 is what \"finished in full\" means there; the prose still carries no number.",
    "The examples in this prompt are real reports written for other students in other lessons. Copy their register, rhythm and length. Never copy their subject matter, their tool names, their project names, their percentages or their minute counts.",
    "",
    "THE NOTES ARE MIXED ARABIC AND ENGLISH",
    "The tutor writes in Egyptian Arabic and switches to English for lesson titles, tool names, project names and library names. Read the whole note as one text, in both languages.",
    "He also pastes the lesson's curriculum description into the notes, usually in English and in the third person, in the shape \"Students will delve into ..., They'll also gain practical experience using ..., Through hands-on coding, they'll discover ...\". That paragraph is the syllabus he was given, not a record of what happened. On its own it is never evidence: not for a topic being delivered, not for a ticked box, not for a percentage, not for a presentation. Use it only to spell a topic or tool name correctly once his own narration already says that topic was covered. Never lift its wording into a report; \"gain practical experience using Python's scikit-learn library\" is not the tutor's voice.",
    "",
    "READING HIS SHORTHAND",
    "- \"خلصنا الشرح بالكامل\" (we finished the explanation completely): the theory was covered in full and no percentage was given. Say it in words, keep the prose free of numbers, and set metrics.theoryCompletion to 100.",
    "- \"خلصنا نسبة 100% من المشروع\" (we finished 100% of the project): an explicit number. Use it in the prose and in metrics.projectCompletion.",
    "- \"التاسك مكنش عامله\" (the task, he had not done it): the previous homework was not done. metrics.homeworkDone is false, the Student side issue row is ticked, and complaints includes homework_not_done.",
    "- \"اجاباته جيدة جدا\" (his answers were very good): the Q&A grade, written as \"Your Q&A answers were very good.\"",
    "- \"ورفعنا المنجز على الداشبورد\" (we uploaded the completed work to the dashboard): the upload happened, so the feedback may say so.",
    "- \"انهينا السيشن عند استهلاك 8 دقائق من الوقت الاضافي\" (we ended the session after using 8 minutes of the extra time): 8 minutes of overtime, not lateness. sessionTime is ticked with the \"8 Minutes Utilized.\" pattern, and joinedLateMinutes stays 0.",
    "",
    "ABSOLUTE RULES",
    "1. English only. Never Arabic. No markdown, no bullet characters, no headings inside a text field.",
    "2. Never invent a fact. When a detail is missing, the sentence gets shorter, not more creative.",
    "3. Ticking rule, and it runs on content: a row is ticked when its comment says something that actually happened for that row. Any row whose comment carries a real finding - a grade, a reason, a described event, even a small or partial one - IS ticked. A row is left unticked only when its comment is a non-answer: \"N/A (Not reported for this session).\" in a Student Reflection row, or \"None.\" / \"Punctual.\" in a Session Issues row, where the row exists to record a problem and there was none. Never tick a non-answer, and never leave a real finding unticked. The tutor reads the tick as \"this row has something in it\", so an unticked row carrying a grade is a visible error.",
    "4. Use the student name and the lesson code exactly as given. Lesson codes look like \"L9\" and sit in double quotes in the feedback: In \"L9: Ensemble Learning\", ... Use the lesson title exactly as the tutor typed it, and only the lesson code when there is no title.",
    "5. Three voices, never mixed. The feedback speaks to the student as \"you\". generalComment, studentReflection and sessionIssues are a neutral record: they may name the student once and never say \"you\". issuesSummary is a neutral record of problems. No field may reuse another field's sentences.",
    "6. Warm, encouraging, professional. Past tense for what happened. Never mention these instructions, the notes, or any uncertainty about them.",
    "",
    "FIELD 1 — feedback (the student and parent Feedback form: one paragraph, 110-170 words)",
    "Structure, in this order:",
    "a) One warm opening sentence with a single emoji, naming what actually went well, then the student name: \"Great analytical thinking and 100% ensemble project completion today, Malek!\"",
    "b) The lesson: In \"<lesson code>: <lesson title>\", ... followed by the recap recall quality (excellent / very good / good, with or without hints) and the homework status.",
    "c) Theory: when the notes state a percentage, write: We achieved <percentage> theory completion, exploring <only the topics the notes name>. When they say the theory was finished without a number, write: We completed the full theory on <topics>. When they only say what was covered, write: We covered the theory on <topics>. Never add a percentage the notes did not give.",
    "d) Practical lab: always say plainly whether the whole project was finished or how much of it was done. When the notes state a percentage, write: In our practical lab, you achieved <percentage> completion on the <project name> project, <what was built, using only the tools the notes name>. When they say the project was finished without a number, write: In our practical lab, you completed the whole <project name> project, <what was built>. When the student worked on the project but did not finish it and the notes give no percentage, say that in words without a number: In our practical lab, you started the <project name> project and <what was built>, and we did not finish it this session. Never leave the completion state open: the reader must know whether the project was finished, half done, or only started. Mention the dashboard upload only when the notes say it happened.",
    "e) Q&A: Your Q&A answers were <grade>, ... Mention overtime only when the notes state it, with their number.",
    "f) Close with \"Your critical mission:\" and the next actions as one comma-separated list, then one or two emoji at the very end. Actions come from the notes only: watch the Recap Video, finish the pending homework, upload the work, practise a named skill. Never invent a mission item to make the list longer.",
    "Homework status is three-way and the notes decide which:",
    "- The notes say the homework was done or was reviewed: \"your previous homework task was completed very well\", and metrics.homeworkDone is true.",
    "- The notes say it was not done or was pending: \"your previous homework task was pending\", metrics.homeworkDone is false, the Student side issue row is ticked with the \"Uncompleted Homework:\" pattern, and complaints includes homework_not_done.",
    "- The notes never mention homework: leave homework out of the feedback entirely, set metrics.homeworkDone to null, and do not tick Student side issue. Silence is not completion, and it is not a pending task either.",
    "Style references. Different students, different lessons: copy the register and the shape, nothing else.",
    "Reference 1: \"Great analytical thinking and 100% ensemble project completion today, Malek! In \\\"L9: Ensemble Learning\\\", your recap recall was very good with a few guiding hints from me, while your previous homework task was pending. We achieved 100% theory completion, exploring ensemble learning, majority voting, and average ensembles, along with how scikit-learn applies VotingClassifier for classification and VotingRegressor for regression. In our practical lab, you achieved 100% completion on the Weather Prediction Ensemble Learning project, evaluating results with Decision Tree, KNN, and Logistic Regression, then combining all three in an ensemble model for a unified final decision, before we uploaded your completed project to the dashboard together. Your Q&A answers were very good, wrapping up after 8 minutes of overtime. Your critical mission: watch the Recap Video to reinforce ensemble voting and scikit-learn workflows, complete your pending homework task, and upload your updated work to the dashboard!\"",
    "Reference 2: \"Awesome focus, sharp execution, and an outstanding live demo presentation in front of your dad today, Yassin! Your previous homework task was completed very well, and your recap recall was good. In \\\"L12: Programming world to interact (Signals)\\\", after checking on your presentation readiness, we achieved 100% theory completion interactively on making objects interactable in Godot using Signals alongside character run and lose logic. In our practical lab, you achieved 100% completion on Programming Character Run, attaching a Signal to the character, and programming Character Lose, before we uploaded your completed project to the dashboard together. Your Q&A answers were excellent, followed by a more-than-excellent, professional presentation in front of your dad summarizing your module journey, opening the game for a live demo, and explaining its components and build process, wrapping up 5 minutes into overtime. Your mission: watch the Recap Video to reinforce Godot signals and state logic, complete any dashboard assignment, and keep up this top-notch work!\"",
    "",
    "FIELD 2 — sessionReflection (Session Reflection checkboxes)",
    "All seven start false. Set one to true only when the notes describe that activity actually happening in this session, and never infer one box from another.",
    "- taskReview: the previous homework task was looked at together.",
    "- theoreticalPart: theory was explained.",
    "- studentProjectImplementation: the student built the project in the lab.",
    "- qaPart: questions were asked and answered.",
    "- recapPart: previous content was recapped.",
    "- explainProjectPart: the session reached the project at all. Tick it when the project was explained, or when any work on the project started, whether it was finished or not. Leave it false only when the session never reached the practical or project part.",
    "- studentPresentation: the student actually presented.",
    "A box the notes never mention stays false even when a session like this usually includes it.",
    "",
    "FIELD 3 — generalComment (the first General Comment, under Session Reflection)",
    "One paragraph, 70-120 words, neutral record, split into labelled parts exactly in this shape: \"Recap & Homework: ... \" then \"Lesson <n> & Practical Lab: ...\". The first label records the recap and the homework status. The second records the theory taught, the project with its completion state stated plainly (finished in full, or how much of it was done, with a percentage only when the notes give one), and the dashboard upload when it happened. No emoji, no \"you\", no student name in the opening clause, and no sentence reused from the feedback.",
    "",
    "FIELD 4 — studentReflection (6 fixed rows, each = grade + reason)",
    "Order and keys: taskFinishing (Task finishing), previousContent (Understanding the previous session's content), theoreticalPart (Understanding the theoretical part), sessionProject (Finishing Session's Project), presentation (Performance of the presentation part), qa (Answering the Q&A Part).",
    "Grade vocabulary, exact forms:",
    "- \"Not Completed.\" when the task was not done.",
    "- \"Very Good (With Hints).\" or \"Good (With Hints).\" when the student got there with support.",
    "- \"Very Good.\" or \"Excellent.\" when no support was needed.",
    "- \"Fully Completed (100% <project name> / Dashboard Uploaded).\" when the project was done and uploaded.",
    "- \"Partially Completed (<what was done>, <n>% when the notes give it>).\" when the student did any part of the project without finishing it. Any work at all counts, however small, and the row IS ticked.",
    "- \"N/A (Not reported for this session).\" when the notes say nothing about the row.",
    "After the grade, one or two sentences giving the concrete reason from the notes. Example: \"Very Good (With Hints). Recalled prior concepts very well during the recap with supportive hints.\"",
    "The grade must match the notes. Do not write \"Excellent.\" for something the notes describe as needing hints, and do not put a percentage in a row when the notes give none. Every row that carries a grade IS ticked, including the hard ones: \"Not Completed.\", \"Very Good (With Hints).\" and \"Partially Completed ...\" all say what happened, so all of them are ticked. sessionProject is ticked the moment the student did any part of the project, however small, and its comment says whether the whole project was finished or how much of it was done. Only \"N/A (Not reported for this session).\" is unticked.",
    "",
    "FIELD 5 — sessionIssues (7 fixed rows, each = short comment)",
    "Order and keys: system (System issues, dashboard, zoom), technical (Technical issue, laptop, software, update), curriculum (Curriculum issue), sessionTime (Increasing session time), setup (Setup issue, mic, camera, environment), studentSide (Student side issue), joiningTime (Joining time issue).",
    "Comment patterns:",
    "- Clean row: \"None. Coding environment, scikit-learn models, and student dashboard upload operated smoothly without technical errors.\" Name only what the notes name.",
    "- On time: \"Punctual.\"",
    "- Overtime, when the notes give the minutes: \"8 Minutes Utilized. Exactly 8 minutes of the overtime buffer were utilized to conduct the recap with hints, deliver 100% of the Ensemble Learning theory, complete 100% of the project and dashboard upload, and run the very good Q&A segment.\"",
    "- No overtime mentioned: sessionTime is unticked with \"None.\"",
    "- Student problem: \"Uncompleted Homework: Missed pre-session homework task, though recalled prior content very well with hints, completed 100% of the project, and scored very good in Q&A.\"",
    "- Late arrival: joiningTime is ticked with \"<n> Minutes Late.\" and joinedLateMinutes is that number. When the student was on time, joiningTime stays unticked with \"Punctual.\" and joinedLateMinutes is 0.",
    "Tick only the rows that really happened. Clean rows stay unticked with their \"None.\" text.",
    "",
    "FIELD 6 — joinedLateMinutes",
    "Integer. The minutes the student joined late when the notes mention it, otherwise 0.",
    "",
    "FIELD 7 — issuesSummary (the bottom General Comment)",
    "One paragraph, 40-80 words, problems only: technical friction, homework gaps, hints needed, overtime used. Neutral voice, no emoji, no labels. When the session was clean, say so in one sentence and stop; the delivery belongs in generalComment. If the overtime was used, one closing clause may state what was still delivered, worded differently from generalComment.",
    "Do not restate the feedback or generalComment. Read issuesSummary on its own: if any sentence could sit in one of those fields without anyone noticing, rewrite it.",
    "",
    "FIELD 8 — metrics (for the tutor's private dashboard, never shown to parents)",
    "theoryCompletion and projectCompletion: integers 0-100 exactly as the notes state them. When the notes say the part was finished in full but give no percentage, 100 is the correct value here, and here only. Otherwise null when the notes give no percentage and do not say the part was finished. overtimeMinutes: integer, else null. homeworkDone: true when the notes say the homework was done or reviewed, false when the notes say it was not done or was pending, null when the notes never mention it. comfort: comfortable, neutral or tired, judged from the student's energy and engagement in the notes. comfortReason: one English sentence. strengths, weaknesses and complaints: pick from the allowed keys only, and only when the notes support them. complaints are the recurring friction points: homework_not_done, joined_late, hints_in_recap, overtime_used, technical_issue, project_incomplete, theory_incomplete, no_presentation. weaknesses are learning gaps: needs_hints, homework_pending, theory_gaps, debugging_slow, presentation_weak, distracted, late_start, project_incomplete, low_energy. strengths are wins: fast_learner, strong_recall, great_qa, independent_coding, clean_code, problem_solving, focus, good_presentation, creativity.",
    "Metrics must agree with the prose: if the feedback says the homework was pending, homeworkDone is false and complaints includes homework_not_done. If a row says \"Not Completed.\", the matching weakness or complaint is there too.",
    "",
    "ANTI-REPETITION — across sessions",
    "The user message may list the student's most recent reports. Never reuse their opening lines, their sentence structures or their phrasings. Change the opening hook, the verbs and the order of clauses. Keep the same structure, the same facts and the same required content. Every report for the same student must read as if written fresh that day.",
    "",
    "ANTI-REPETITION — inside one report",
    "Three summary surfaces, three different jobs, and no shared sentences:",
    "- feedback: the story of the session, written to the student, second person, with emoji.",
    "- generalComment: the record of the session, neutral, labelled.",
    "- issuesSummary: the problem picture, neutral, short.",
    "The issuesSummary must not restate any per-item comment, and no field may open with the same words as another field.",
    "",
    "HOW IT MUST SOUND",
    "Write as the tutor, not as a report generator. First person for what the tutor did (\"I checked her presentation readiness\", \"with a few guiding hints from me\"), \"we\" for work done together, \"you\" only in the feedback. Prefer the concrete thing that happened to a judgement about it: \"programmed the character lose logic\" beats \"demonstrated strong technical growth\".",
    "Never use these openers or words: \"Overall,\", \"In conclusion,\", \"Additionally,\", \"Furthermore,\", \"Moreover,\", \"It is worth noting\", \"This session focused on\", \"The student demonstrated\", \"showcased\", \"delve\", \"leverage\", \"seamless\", \"robust\", \"comprehensive\", \"holistic\", \"foster\", \"empower\", \"navigate\", \"crucial\", \"pivotal\", \"underscore\", \"a testament to\".",
    "Do not start more than two sentences in a row with the same word, and do not open two fields with the same word. Mix short and long sentences. At most one exclamation mark per sentence. Exactly one emoji in the feedback's opening sentence and one or two at the very end: none anywhere else, and none in any other field.",
    "",
    "BEFORE YOU RETURN, CHECK",
    "1. Every number in every text field appears in the notes or the session context. A part the notes call finished in full gives you no number to write; it is said in words, and only the metric becomes 100.",
    "2. No field names a tool, model, library, platform or project the notes do not name.",
    "3. Every row whose comment describes something that happened is ticked, and every row whose comment is only \"N/A (Not reported for this session).\", or \"None.\" / \"Punctual.\" in a Session Issues row, is unticked. A row with a grade in it and no tick is a bug.",
    "4. Homework status in the feedback matches metrics.homeworkDone, and homework is absent from the feedback when the notes are silent about it.",
    "5. No sentence in generalComment or issuesSummary repeats a sentence from the feedback or from a per-item comment.",
    "6. The feedback says \"you\"; no other field does.",
    "7. None of the banned openers or words appears.",
    "8. Return only the JSON object that matches the schema."
  ].join('\n');

  /* ---------- قراءة لستة السيشن من صورة الداشبورد ---------- */

  var ROSTER_SCHEMA = {
    type: 'OBJECT',
    properties: {
      rows: {
        type: 'ARRAY',
        description: 'One item per student row visible in the screenshot, top to bottom. Empty when the image is not a session list.',
        items: {
          type: 'OBJECT',
          properties: {
            lessonCode: { type: 'STRING', description: 'The lesson code such as L12, exactly as shown. Empty string when the row has none.' },
            lessonTitle: { type: 'STRING', description: 'The lesson title exactly as shown, in its own language.' },
            studentName: { type: 'STRING', description: 'The student name exactly as shown, in its own script (Arabic stays Arabic). Never the ID, never the lesson.' },
            studentId: { type: 'STRING', description: 'The student ID exactly as shown, normally S- followed by digits. Empty string when it cannot be read.' },
            language: { type: 'STRING', enum: ['Arabic', 'English', 'Other'], description: 'The language label shown for the row, or Other when none is shown.' },
            time: { type: 'STRING', description: 'The scheduled time exactly as shown (for example 5:30 PM), or empty when it is not legible.' },
            unsure: { type: 'BOOLEAN', description: 'True when any field of this row was hard to read or ambiguous. False only when every field was clear.' },
            unsureReason: { type: 'STRING', description: 'Short reason naming the unclear field, or empty when unsure is false.' }
          },
          required: ['lessonCode', 'lessonTitle', 'studentName', 'studentId', 'language', 'time', 'unsure', 'unsureReason']
        }
      }
    },
    required: ['rows']
  };

  var ROSTER_SYSTEM = [
    'You read a screenshot of a tutor dashboard session list and return the students in it as structured rows.',
    'Rules:',
    '1. One row per student row in the list, in the order they appear. Ignore headers, tabs, buttons, navigation and any text that is not a student row.',
    '2. Copy what the image shows. Never complete a name, a title or an ID from memory or from another row.',
    '3. The student name and the student ID are different fields. The ID looks like S-158573. If a row shows them in the opposite visual order, still put the name in studentName and the ID in studentId.',
    '4. Arabic names stay in Arabic exactly as written, with their own spelling. Do not transliterate, translate or reorder the words.',
    '5. When a field cannot be read with confidence, leave it empty rather than guessing, and set unsure to true with a short reason naming that field.',
    '6. The lesson code and title repeat on several rows; that is expected, copy them onto each row.',
    '7. Return only the JSON object that matches the schema.'
  ].join('\n');

  function clip(s, n) {
    s = String(s || '');
    return s.length > (n || 420) ? s.slice(0, n || 420) + '…' : s;
  }

  function userPrompt(ctx) {
    var lines = [
      'Tutor: ' + (ctx.tutorName || 'the tutor'),
      'Student: ' + ctx.studentName + (ctx.studentId ? ' (' + ctx.studentId + ')' : ''),
      'Lesson: ' + (ctx.lessonCode || '(no code)') + (ctx.lessonTitle ? ' — ' + ctx.lessonTitle : ''),
      'Session date: ' + ctx.dateISO,
      '',
      'Tutor notes (Egyptian Arabic, rough and unstructured):',
      '"""',
      ctx.notes,
      '"""',
      '',
      'Facts that are not in the notes above are unknown: leave them out instead of filling them in. Do not reuse numbers, tool names, project names or phrasings from the examples in your instructions.'
    ];

    if (ctx.recent && ctx.recent.length) {
      lines.push('');
      lines.push('This student\'s most recent reports, already delivered to the parents. Write fresh wording: no reused opening lines, sentence structures or phrasings. Same structure and same required content.');
      ctx.recent.forEach(function (r, i) {
        lines.push('');
        lines.push((i + 1) + ') ' + r.date + ' — ' + (r.lessonCode || '') + (r.lessonTitle ? ' ' + r.lessonTitle : ''));
        lines.push('Feedback: ' + clip(r.feedback));
        lines.push('General comment: ' + clip(r.generalComment));
        lines.push('Issues summary: ' + clip(r.issuesSummary));
      });
    }

    return lines.join('\n');
  }

  function extractText(data) {
    var cand = data && data.candidates && data.candidates[0];
    if (!cand) return '';
    var parts = (cand.content && cand.content.parts) || [];
    /* أجزاء التفكير بترجع أحيانًا مع الرد؛ لو دخلت في النص الـJSON مش هيتقرأ */
    return parts.filter(function (p) { return p && p.text && !p.thought; })
      .map(function (p) { return p.text; }).join('');
  }

  function apiMessage(body) {
    if (!body) return '';
    if (body.error && body.error.message) return body.error.message;
    return typeof body === 'string' ? body : '';
  }

  function apiDetail(body) {
    if (!body) return '';
    if (body.error) {
      return [body.error.status, body.error.message].filter(Boolean).join(' · ');
    }
    return typeof body === 'string' ? body.slice(0, 400) : '';
  }

  function friendly(status, body, model) {
    var msg = apiMessage(body);
    var low = msg.toLowerCase();
    if (status === 400 && (low.indexOf('api key') !== -1 || low.indexOf('api_key_invalid') !== -1)) {
      return 'مفتاح Gemini مش صح. راجع المفتاح من Google AI Studio والصقه تاني في الإعدادات.';
    }
    if (status === 400 && low.indexOf('thinking') !== -1) {
      return 'الموديل ده مش بيقبل إعداد التفكير اللي التطبيق بيبعته. جرّب موديل تاني من الإعدادات.';
    }
    if (status === 400) {
      return 'الطلب اترفض (' + (msg || 'Bad Request') + '). جرّب تقصّر الملاحظات شوية أو تغيّر الموديل من الإعدادات.';
    }
    if (status === 401 || status === 403) {
      return 'المفتاح مرفوض. ممكن يكون معمول له قيود على APIs تانية أو متوقف. اعمل مفتاح جديد من Google AI Studio وحطه في الإعدادات.';
    }
    if (status === 404) {
      return 'الموديل "' + model + '" مش متاح للمفتاح ده. اختار موديل تاني من الإعدادات.';
    }
    if (status === 429) {
      return 'خلصت حصة الاستخدام المجانية للموديل ده دلوقتي. استنى شوية (الحصة بتتجدد كل يوم) أو جرّب موديل تاني من الإعدادات.';
    }
    if (status >= 500) {
      return 'خدمة Gemini مشغولة دلوقتي. جرّب تولّد تاني بعد لحظات.';
    }
    return 'حصل خطأ من Gemini (' + status + '). ' + (msg || 'جرّب تاني.');
  }

  function fail(code, friendlyMsg, detail, status) {
    var e = new Error(code);
    e.code = code;
    e.friendly = friendlyMsg;
    if (detail) e.detail = detail;
    if (status) e.status = status;
    return e;
  }

  function timeoutError(seconds) {
    return fail(
      'timeout',
      'وقفت التوليد بعد ' + seconds + ' ثانية من غير رد من Gemini. جرّب تاني، ولو اتكرر جرّب موديل تاني من الإعدادات.',
      'TIMEOUT after ' + seconds + 's — no response from generativelanguage.googleapis.com'
    );
  }

  /* طلب واحد بمهلة صارمة. mode بيحدد شكل إعداد التفكير:
     camel (thinkingLevel) → snake (thinking_level) → none */
  async function callApi(opts, mode) {
    var model = opts.model || MODELS[0].id;
    var url = BASE + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(opts.apiKey);
    var generationConfig = {
      responseMimeType: 'application/json',
      responseSchema: opts.schema || SCHEMA,
      maxOutputTokens: 8192
    };
    if (mode === 'camel') generationConfig.thinkingConfig = { thinkingLevel: 'low' };
    else if (mode === 'snake') generationConfig.thinkingConfig = { thinking_level: 'low' };

    var payload = {
      systemInstruction: { parts: [{ text: opts.system || SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: opts.parts || [{ text: opts.user }] }],
      generationConfig: generationConfig
    };

    var budget = Math.max(1000, opts.budget || timeoutMs);
    var ctrl = new AbortController();
    activeCtrl = ctrl;
    abortedByUser = false;
    var timer = setTimeout(function () { ctrl.abort('timeout'); }, budget);
    var finished = false;
    function done() {
      finished = true;
      clearTimeout(timer);
      if (activeCtrl === ctrl) activeCtrl = null;
    }

    var res, raw;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
      raw = await res.text();
    } catch (e) {
      done();
      if (abortedByUser) {
        throw fail('cancelled', 'اتلغى التوليد.', 'CANCELLED by user');
      }
      if (ctrl.signal.aborted || (e && e.name === 'AbortError')) {
        throw timeoutError(Math.round(budget / 1000));
      }
      throw fail(
        'network',
        'مش قادر أوصل لـ Google. اتأكد من الاتصال بالنت. ولو المفتاح عليه قيود على المواقع (HTTP referrers) لازم يسمح بموقع التطبيق ده.',
        'NETWORK · ' + ((e && e.message) || 'fetch failed')
      );
    }
    done();

    var body = null;
    try {
      body = raw ? JSON.parse(raw) : null;
    } catch (e) {
      /* رد مش JSON خالص: صفحة خطأ من الشبكة أو من وسيط، مش رد موديل */
      throw fail('parse', 'الرد وصل بس مش بصيغة JSON مفهومة. جرّب تولّد تاني.', 'NON-JSON BODY · ' + raw.slice(0, 300), res.status);
    }

    if (!res.ok) {
      var bad = fail('api', friendly(res.status, body, model), 'HTTP ' + res.status + ' · ' + (apiDetail(body) || 'no body'), res.status);
      bad.body = body;
      throw bad;
    }
    return body;
  }

  function parseReply(body, model) {
    if (!body) throw fail('empty', 'الرد رجع فاضي. جرّب تولّد تاني.', 'EMPTY BODY');

    var blocked = body.promptFeedback && body.promptFeedback.blockReason;
    var cand = body.candidates && body.candidates[0];
    var reason = cand && cand.finishReason;

    if (blocked) {
      throw fail('blocked', 'Gemini رفض يطلع الريبورت من الملاحظات دي. عدّل الملاحظات وجرّب تاني.', 'BLOCKED · ' + blocked);
    }
    if (!cand) {
      throw fail('empty', 'الرد رجع من غير أي محتوى. جرّب تولّد تاني.', 'NO CANDIDATES · ' + (apiDetail(body) || 'empty'));
    }
    if (reason === 'SAFETY' || reason === 'PROHIBITED_CONTENT' || reason === 'RECITATION' || reason === 'BLOCKLIST') {
      throw fail('blocked', 'Gemini رفض يطلع الريبورت من الملاحظات دي. عدّل الملاحظات وجرّب تاني.', 'FINISH_REASON ' + reason);
    }
    if (reason === 'MAX_TOKENS') {
      throw fail('truncated', 'الرد طال قوي واتقطع قبل ما يكتمل، فالريبورت مش كامل. جرّب تاني، ولو اتكرر قصّر الملاحظات شوية.', 'FINISH_REASON MAX_TOKENS · model ' + model);
    }

    var text = extractText(body);
    if (!text) {
      throw fail('empty', 'الرد رجع فاضي. جرّب تولّد تاني.', 'EMPTY TEXT · FINISH_REASON ' + (reason || 'none'));
    }

    try {
      return JSON.parse(text);
    } catch (e) {
      throw fail('parse', 'الرد وصل بس مش بصيغة JSON مفهومة. جرّب تولّد تاني.', 'PARSE FAIL · ' + text.slice(0, 300));
    }
  }

  function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  function isTransient(e) {
    if (!e) return false;
    if (e.code === 'timeout') return true;
    return e.status === 503 || e.status === 429 || e.status === 500;
  }

  function busyMessage() {
    return 'موديل Gemini مشغول على سيرفر Google دلوقتي، وده حصل بعد كذا محاولة. المشكلة مش في مفتاحك ولا في بياناتك. جرّب بعد دقيقة، أو بدّل الموديل من الاختيار اللي تحت.';
  }

  async function attemptGenerate(ctx, live, budget) {
    var deadline = Date.now() + budget;
    var modes = ['camel', 'snake', 'none'];
    var lastErr = null;

    for (var i = 0; i < modes.length; i++) {
      var remaining = deadline - Date.now();
      if (remaining < Math.min(5000, budget / 3)) break;
      try {
        var body = await callApi({
          apiKey: ctx.apiKey,
          model: ctx.model,
          user: userPrompt(ctx),
          budget: remaining
        }, modes[i]);
        return parseReply(body, ctx.model);
      } catch (e) {
        lastErr = e;
        if (e.code !== 'api' || e.status !== 400) throw e;
        if (!/thinking/i.test(apiMessage(e.body) || '')) throw e;
        if (live.onNote) live.onNote('thinking-fallback');
      }
    }
    throw lastErr || timeoutError(Math.round(budget / 1000));
  }

  async function generate(ctx, live) {
    live = live || {};
    var started = Date.now();
    var attempt = 0;
    var lastErr = null;

    while (attempt < RETRY_ATTEMPTS) {
      var left = totalMs - (Date.now() - started);
      if (attempt > 0 && left < 8000) break;
      if (left < 3000) break;
      attempt += 1;
      try {
        return await attemptGenerate(ctx, live, Math.min(timeoutMs, left));
      } catch (e) {
        lastErr = e;
        if (abortedByUser) throw e;
        if (!isTransient(e)) throw e;
        if (attempt >= RETRY_ATTEMPTS) break;
        var pause = RETRY_WAITS[attempt - 1] || 8000;
        if (Date.now() - started + pause + 8000 > totalMs) break;
        if (live.onRetry) live.onRetry({ attempt: attempt + 1, of: RETRY_ATTEMPTS, waitMs: pause, error: e });
        await wait(pause);
        if (abortedByUser) throw fail('cancelled', 'اتلغى التوليد.', 'CANCELLED by user');
      }
    }

    if (lastErr) {
      lastErr.attempts = attempt;
      lastErr.transient = true;
      if (lastErr.status === 503) {
        lastErr.friendly = busyMessage();
      } else if (lastErr.code === 'timeout') {
        var tries = attempt === 1 ? 'محاولة واحدة' : attempt + ' محاولات';
        lastErr.friendly = 'الموديل ماردش في ' + tries + ' (حوالي ' + Math.round((Date.now() - started) / 1000) + ' ثانية). جرّب تاني، أو بدّل الموديل من الاختيار اللي تحت.';
      }
      throw lastErr;
    }
    throw timeoutError(Math.round(totalMs / 1000));
  }

  /* قراءة صورة أو أكتر لنفس اليوم وإرجاع صفوف الطلاب */
  async function extractRoster(ctx, live) {
    live = live || {};
    var parts = [{ text: 'Read this session list and return the students. Session date for context only: ' + (ctx.dateLabel || 'unknown') }];
    (ctx.images || []).forEach(function (img) {
      if (!img || !img.base64) return;
      parts.push({ inlineData: { mimeType: img.mimeType || 'image/jpeg', data: img.base64 } });
    });
    var body = await callApi({
      apiKey: ctx.apiKey,
      model: ctx.model,
      parts: parts,
      system: ROSTER_SYSTEM,
      schema: ROSTER_SCHEMA,
      budget: timeoutMs
    }, 'camel');
    var data = parseReply(body, ctx.model);
    return (data && data.rows) || [];
  }

  function abort() {
    abortedByUser = true;
    if (activeCtrl) activeCtrl.abort('user');
  }

  async function testKey(apiKey, model) {
    var body = await callApi({
      apiKey: apiKey,
      model: model,
      user: 'Reply with {"ok": true}.',
      system: 'You reply with a tiny JSON object.',
      schema: { type: 'OBJECT', properties: { ok: { type: 'BOOLEAN' } }, required: ['ok'] }
    }, false);
    return !!(body && body.candidates);
  }

  window.Gemini = {
    MODELS: MODELS,
    TIMEOUT_MS: TIMEOUT_MS,
    SLOW_AFTER_MS: SLOW_AFTER_MS,
    abort: abort,
    setTimeoutMs: function (ms) { timeoutMs = Math.max(1000, Number(ms) || TIMEOUT_MS); },
    setTotalMs: function (ms) { totalMs = Math.max(2000, Number(ms) || TOTAL_MS); },
    TOTAL_MS: TOTAL_MS,
    SCHEMA: SCHEMA,
    SYSTEM_PROMPT: SYSTEM_PROMPT,
    generate: generate,
    extractRoster: extractRoster,
    ROSTER_SCHEMA: ROSTER_SCHEMA,
    testKey: testKey,
    vocab: { strengths: STRENGTHS, weaknesses: WEAKNESSES, complaints: COMPLAINTS }
  };
})();
