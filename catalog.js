/*
 * مِنَصَّةُ الأستاذِ حسَّان الحموي التَّعليميَّةُ الذَّكيَّةُ
 * خريطة المراحل والمقرّرات (catalog.js)
 * لإضافة مقرّر جديد (أو فرع اختياريّ): ارفع ملفّه داخل مجلّد data/ ثمّ بدّل status إلى "live".
 */
window.PLATFORM_CATALOG = {
  "platformName": "مِنَصَّةُ الأستاذِ حسَّان الحموي التَّعليميَّةُ الذَّكيَّةُ",
  "platformTagline": "منصة تعليمية شاملة للّغة العربية وآدابها — تجمع بين شروحات موثوقة واختبارات تفاعلية بلا حدّ ومساعد ذكيّ لجميع المراحل الدراسية.",
  "workerUrl": "https://long-dream-8fc1.hassan23121998.workers.dev/",
  "officialUrl": "https://hassan-alhamwi-ai.github.io/",
  "pricingNote": "متاحة مجانًا مبدئيًا، وبرسوم رمزية ميسّرة لاحقًا.",
  "stages": [
    {
      "id": "irab",
      "title": "تأسيس الإعراب والنحو",
      "icon": "📘",
      "description": "مسار تأسيسيّ متدرّج لبناء مهارة الإعراب والتحليل النحويّ من الأساس حتى التطبيق المتقدّم.",
      "courses": [
        {
          "id": "irab-level1",
          "title": "تعليم الإعراب — المستوى الأول (التأسيسي)",
          "status": "live",
          "dataFile": "data/irab-level1.js",
          "summary": "منهج تحليليّ وظيفيّ متكامل يغطّي الجملة وأقسام الكلمة والمعرب والمبنيّ وعلامات النيابة والمضارع والمرفوعات والمنصوبات والمجرورات والتوابع والإعراب المحلّيّ.",
          "badges": ["13 محورًا", "33 درسًا", "10 تطبيقات محلولة", "42 س وج", "84 سؤالًا"]
        },
        {
          "id": "irab-level2",
          "title": "تعليم الإعراب — المستوى الثاني",
          "status": "soon",
          "dataFile": "data/irab-level2.js",
          "summary": "توسّع تدريجيّ في أبواب النحو والإعراب مع تدريبات تطبيقيّة أوسع على النصوص.",
          "badges": ["قريبًا"]
        },
        {
          "id": "irab-level3",
          "title": "التطبيق الإعرابيّ المتقدّم",
          "status": "soon",
          "dataFile": "data/irab-level3.js",
          "summary": "تحليل نصوص أدبيّة وشعريّة عالية الدقّة ومعالجة مسائل الخلاف النحويّ.",
          "badges": ["قريبًا"]
        }
      ]
    },
    {
      "id": "school-basic",
      "title": "الصفوف الانتقالية والتاسع",
      "icon": "🎒",
      "description": "مقرّرات مبسّطة ومنظّمة وتدريبات تفاعلية لبناء أساس لغويّ متين قبل المرحلة الثانويّة.",
      "courses": [
        {
          "id": "trans-grades",
          "title": "الصفوف الانتقالية",
          "status": "soon",
          "dataFile": "data/trans-grades.js",
          "summary": "دروس مبسّطة وتمارين تفاعلية مصنّفة حسب الوحدات الدراسية.",
          "badges": ["قريبًا"]
        },
        {
          "id": "grade9-arabic",
          "title": "اللغة العربية — الصفّ التاسع",
          "status": "soon",
          "dataFile": "data/grade9-arabic.js",
          "summary": "شروحات دقيقة وبنوك أسئلة واختبارات فوريّة للتحضير لامتحان الصفّ التاسع.",
          "badges": ["قريبًا"]
        }
      ]
    },
    {
      "id": "bac",
      "title": "البكالوريا",
      "icon": "🎓",
      "description": "إعداد شامل ومنهجيّ لمقرّر اللغة العربية لطلبة الشهادة الثانويّة (العلميّ والأدبيّ).",
      "courses": [
        {
          "id": "bac-arabic",
          "title": "اللغة العربية — البكالوريا",
          "status": "soon",
          "dataFile": "data/bac-arabic.js",
          "summary": "قواعد، تطبيقات نصوص، بلاغة، إملاء، واختبارات تفاعلية شاملة مع توضيح فوريّ.",
          "badges": ["قريبًا"]
        }
      ]
    },
    {
      "id": "university",
      "title": "المرحلة الجامعية",
      "icon": "🏛️",
      "description": "الخطّة الدراسية الكاملة لقسم اللغة العربية وآدابها (أربع سنوات دراسية مقسّمة إلى فصلين في كلّ سنة) بإشراف الأستاذ حسان الحموي.",
      "years": [
        {
          "id": "uni-y1",
          "title": "السنة الأولى",
          "semesters": [
            {
              "id": "uni-y1-s1",
              "title": "الفصل الأول",
              "courses": [
                {
                  "id": "uni-y1-s1-nahw-sarf",
                  "title": "النحو والصرف",
                  "status": "soon",
                  "dataFile": "data/uni-y1-s1-nahw-sarf.js",
                  "summary": "تأسيس جامعيّ في مباحث النحو والصرف للسنة الأولى مع شواهد مضبوطة وتدريبات تطبيقيّة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y1-s1-balagha",
                  "title": "البلاغة العربية",
                  "status": "soon",
                  "dataFile": "data/uni-y1-s1-balagha.js",
                  "summary": "أسس علوم البلاغة العربية (البيان والمعاني والبديع) مع شواهد وتطبيقات نصيّة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y1-s1-adab-jahili",
                  "title": "الأدب الجاهلي",
                  "status": "soon",
                  "dataFile": "data/uni-y1-s1-adab-jahili.js",
                  "summary": "دراسة الشعر والنثر في العصر الجاهليّ وتحليل أبرز نصوصه واتجاهاته الفنيّة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y1-s1-usul-bahth",
                  "title": "أصول البحث",
                  "status": "soon",
                  "dataFile": "data/uni-y1-s1-usul-bahth.js",
                  "summary": "قواعد البحث العلميّ وخطواته وطرائق التوثيق وإعداد البحوث الأكاديميّة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y1-s1-tarikh-jahili",
                  "title": "تاريخ العصر الجاهلي",
                  "status": "soon",
                  "dataFile": "data/uni-y1-s1-tarikh-jahili.js",
                  "summary": "الملامح التاريخية والاجتماعية والثقافية لحياة العرب قبل الإسلام.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y1-s1-foreign",
                  "title": "اللغة الأجنبية",
                  "isElective": true,
                  "summary": "مقرّر يضمّ فرعين اختياريين؛ يختار الطالب أحدهما وفق تخصّصه.",
                  "badges": ["فرعان اختياريان"],
                  "branches": [
                    { "id": "uni-y1-s1-english", "title": "اللغة الإنكليزية", "status": "soon", "dataFile": "data/uni-y1-s1-english.js" },
                    { "id": "uni-y1-s1-french", "title": "اللغة الفرنسية", "status": "soon", "dataFile": "data/uni-y1-s1-french.js" }
                  ]
                }
              ]
            },
            {
              "id": "uni-y1-s2",
              "title": "الفصل الثاني",
              "courses": [
                {
                  "id": "uni-y1-s2-nahw-sarf",
                  "title": "النحو والصرف",
                  "status": "soon",
                  "dataFile": "data/uni-y1-s2-nahw-sarf.js",
                  "summary": "استكمال مباحث النحو والصرف للفصل الثاني من السنة الأولى مع التحليل والتطبيق.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y1-s2-arud",
                  "title": "العروض وموسيقا الشعر",
                  "status": "soon",
                  "dataFile": "data/uni-y1-s2-arud.js",
                  "summary": "البحور الشعرية والتقطيع العروضيّ والزحافات والعلل والقافية وموسيقا الشعر.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y1-s2-adab-jahili",
                  "title": "الأدب الجاهلي",
                  "status": "soon",
                  "dataFile": "data/uni-y1-s2-adab-jahili.js",
                  "summary": "استكمال دراسة الأدب الجاهليّ وتحليل نصوصه الشعرية والنثرية وأعلامه.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y1-s2-maktaba",
                  "title": "المكتبة العربية",
                  "status": "soon",
                  "dataFile": "data/uni-y1-s2-maktaba.js",
                  "summary": "التعريف بأمهات المصادر والمراجع والمعاجم العربية وطرائق البحث والإفادة منها.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y1-s2-ancient",
                  "title": "اللغة القديمة",
                  "isElective": true,
                  "summary": "مقرّر يضمّ فرعين اختياريين من اللغات القديمة ذات الصلة بالتراث العربيّ.",
                  "badges": ["فرعان اختياريان"],
                  "branches": [
                    { "id": "uni-y1-s2-persian", "title": "اللغة الفارسية", "status": "soon", "dataFile": "data/uni-y1-s2-persian.js" },
                    { "id": "uni-y1-s2-hebrew", "title": "اللغة العبرية", "status": "soon", "dataFile": "data/uni-y1-s2-hebrew.js" }
                  ]
                },
                {
                  "id": "uni-y1-s2-foreign",
                  "title": "اللغة الأجنبية",
                  "isElective": true,
                  "summary": "مقرّر يضمّ فرعين اختياريين؛ يختار الطالب أحدهما وفق تخصّصه.",
                  "badges": ["فرعان اختياريان"],
                  "branches": [
                    { "id": "uni-y1-s2-english", "title": "اللغة الإنكليزية", "status": "soon", "dataFile": "data/uni-y1-s2-english.js" },
                    { "id": "uni-y1-s2-french", "title": "اللغة الفرنسية", "status": "soon", "dataFile": "data/uni-y1-s2-french.js" }
                  ]
                }
              ]
            }
          ]
        },
        {
          "id": "uni-y2",
          "title": "السنة الثانية",
          "semesters": [
            {
              "id": "uni-y2-s1",
              "title": "الفصل الأول",
              "courses": [
                {
                  "id": "uni-y2-s1-nahw-sarf",
                  "title": "النحو والصرف",
                  "status": "soon",
                  "dataFile": "data/uni-y2-s1-nahw-sarf.js",
                  "summary": "أبواب النحو والصرف المقرّرة للفصل الأول من السنة الثانية مع شواهد وتحليل.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y2-s1-ulum-quran",
                  "title": "علوم القرآن الكريم",
                  "status": "soon",
                  "dataFile": "data/uni-y2-s1-ulum-quran.js",
                  "summary": "مباحث الوحي والنزول وجمع القرآن والتفسير والإعجاز البيانيّ واللغويّ.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y2-s1-sadr-islam",
                  "title": "أدب صدر الإسلام",
                  "status": "soon",
                  "dataFile": "data/uni-y2-s1-sadr-islam.js",
                  "summary": "الشعر والنثر في عصر النبوّة والخلافة الراشدة وأثر الإسلام في اللغة والأدب.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y2-s1-tarikh-arab-islam",
                  "title": "تاريخ العرب والإسلام",
                  "status": "soon",
                  "dataFile": "data/uni-y2-s1-tarikh-arab-islam.js",
                  "summary": "تاريخ العرب والإسلام في صدر الإسلام والعصر الأمويّ وأبرز تحوّلاته الحضاريّة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y2-s1-ancient",
                  "title": "اللغة القديمة",
                  "isElective": true,
                  "summary": "مقرّر يضمّ فرعين اختياريين من اللغات القديمة ذات الصلة بالتراث العربيّ.",
                  "badges": ["فرعان اختياريان"],
                  "branches": [
                    { "id": "uni-y2-s1-persian", "title": "اللغة الفارسية", "status": "soon", "dataFile": "data/uni-y2-s1-persian.js" },
                    { "id": "uni-y2-s1-hebrew", "title": "اللغة العبرية", "status": "soon", "dataFile": "data/uni-y2-s1-hebrew.js" }
                  ]
                },
                {
                  "id": "uni-y2-s1-foreign",
                  "title": "اللغة الأجنبية",
                  "isElective": true,
                  "summary": "مقرّر يضمّ فرعين اختياريين؛ يختار الطالب أحدهما وفق تخصّصه.",
                  "badges": ["فرعان اختياريان"],
                  "branches": [
                    { "id": "uni-y2-s1-english", "title": "اللغة الإنكليزية", "status": "soon", "dataFile": "data/uni-y2-s1-english.js" },
                    { "id": "uni-y2-s1-french", "title": "اللغة الفرنسية", "status": "soon", "dataFile": "data/uni-y2-s1-french.js" }
                  ]
                }
              ]
            },
            {
              "id": "uni-y2-s2",
              "title": "الفصل الثاني",
              "courses": [
                {
                  "id": "uni-y2-s2-nahw-sarf",
                  "title": "النحو والصرف",
                  "status": "soon",
                  "dataFile": "data/uni-y2-s2-nahw-sarf.js",
                  "summary": "استكمال مباحث النحو والصرف للفصل الثاني من السنة الثانية مع تطبيقات نصيّة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y2-s2-ulum-hadith",
                  "title": "علوم الحديث الشريف",
                  "status": "soon",
                  "dataFile": "data/uni-y2-s2-ulum-hadith.js",
                  "summary": "مصطلح الحديث ومناهج المحدّثين والرواية والدراية والبيان النبويّ.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y2-s2-adab-umawi",
                  "title": "الأدب الأموي",
                  "status": "soon",
                  "dataFile": "data/uni-y2-s2-adab-umawi.js",
                  "summary": "اتجاهات الشعر والنثر في العصر الأمويّ: النقائض والغزل والشعر السياسيّ والخطابة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y2-s2-balagha",
                  "title": "البلاغة العربية",
                  "status": "soon",
                  "dataFile": "data/uni-y2-s2-balagha.js",
                  "summary": "دراسة معمّقة في علوم البلاغة وتطبيقاتها في النصوص الشعرية والنثرية.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y2-s2-mabade-naqd",
                  "title": "مبادئ النقد ونظرية الأدب",
                  "status": "soon",
                  "dataFile": "data/uni-y2-s2-mabade-naqd.js",
                  "summary": "مدخل إلى طبيعة الأدب ووظيفته والأجناس الأدبيّة ومفاهيم النقد الأساسيّة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y2-s2-foreign",
                  "title": "اللغة الأجنبية",
                  "isElective": true,
                  "summary": "مقرّر يضمّ فرعين اختياريين؛ يختار الطالب أحدهما وفق تخصّصه.",
                  "badges": ["فرعان اختياريان"],
                  "branches": [
                    { "id": "uni-y2-s2-english", "title": "اللغة الإنكليزية", "status": "soon", "dataFile": "data/uni-y2-s2-english.js" },
                    { "id": "uni-y2-s2-french", "title": "اللغة الفرنسية", "status": "soon", "dataFile": "data/uni-y2-s2-french.js" }
                  ]
                }
              ]
            }
          ]
        },
        {
          "id": "uni-y3",
          "title": "السنة الثالثة",
          "semesters": [
            {
              "id": "uni-y3-s1",
              "title": "الفصل الأول",
              "courses": [
                {
                  "id": "uni-y3-s1-nahw-tarikh",
                  "title": "النحو وتاريخه",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s1-nahw-tarikh.js",
                  "summary": "نشأة النحو العربيّ ومدارسه (البصرة والكوفة وبغداد والأندلس) وأبرز أعلامه.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s1-shir-abbasi",
                  "title": "الشعر العباسي",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s1-shir-abbasi.js",
                  "summary": "تحوّلات الشعر العربيّ في العصر العباسيّ وأبرز تياراته الفنية وشعرائه.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s1-shir-andalusi",
                  "title": "الشعر الأندلسي",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s1-shir-andalusi.js",
                  "summary": "خصائص الشعر الأندلسيّ وأغراضه والموشّحات وشعر الطبيعة والرثاء.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s1-fiqh-lugha",
                  "title": "فقه اللغة",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s1-fiqh-lugha.js",
                  "summary": "خصائص العربية واللهجات والاشتقاق والترادف والمشترك اللفظيّ والمعرّب.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s1-tarikh-abbasi-andalusi",
                  "title": "تاريخ العصر العباسي والأندلسي",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s1-tarikh-abbasi-andalusi.js",
                  "summary": "الحياة السياسية والحضارية والثقافية في المشرق العباسيّ والأندلس.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s1-naqd-qadim",
                  "title": "النقد القديم",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s1-naqd-qadim.js",
                  "summary": "قضايا النقد العربيّ القديم ومناهج النقّاد الأوائل ونظرياتهم النقديّة.",
                  "badges": ["قريبًا"]
                }
              ]
            },
            {
              "id": "uni-y3-s2",
              "title": "الفصل الثاني",
              "courses": [
                {
                  "id": "uni-y3-s2-nahw-masael",
                  "title": "النحو ومسائله",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s2-nahw-masael.js",
                  "summary": "مسائل الخلاف النحويّ والتعليل والتأويل النحويّ في التراث العربيّ.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s2-nathr-abbasi",
                  "title": "النثر العباسي",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s2-nathr-abbasi.js",
                  "summary": "تطوّر النثر الفنيّ في العصر العباسيّ: الرسائل والمقامات والتأليف الأدبيّ.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s2-nathr-andalusi",
                  "title": "النثر الأندلسي",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s2-nathr-andalusi.js",
                  "summary": "فنون النثر في الأندلس والرسائل الأدبيّة والرحلات والتصنيف النثريّ.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s2-manhaj-tahqiq",
                  "title": "منهج البحث والتحقيق",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s2-manhaj-tahqiq.js",
                  "summary": "أصول تحقيق المخطوطات ومقابلة النسخ وضبط النصّ والتوثيق العلميّ.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s2-naqd-qadim",
                  "title": "النقد القديم",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s2-naqd-qadim.js",
                  "summary": "استكمال قضايا النقد التراثيّ: اللفظ والمعنى وعمود الشعر والسرقات الأدبيّة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s2-lisaniyat",
                  "title": "اللسانيات",
                  "status": "soon",
                  "dataFile": "data/uni-y3-s2-lisaniyat.js",
                  "summary": "مدخل إلى علم اللغة الحديث ومستويات التحليل الصوتيّ والصرفيّ والتركيبيّ والدلاليّ.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y3-s2-foreign",
                  "title": "اللغة الأجنبية",
                  "isElective": true,
                  "summary": "مقرّر يضمّ فرعين اختياريين؛ يختار الطالب أحدهما وفق تخصّصه.",
                  "badges": ["فرعان اختياريان"],
                  "branches": [
                    { "id": "uni-y3-s2-english", "title": "اللغة الإنكليزية", "status": "soon", "dataFile": "data/uni-y3-s2-english.js" },
                    { "id": "uni-y3-s2-french", "title": "اللغة الفرنسية", "status": "soon", "dataFile": "data/uni-y3-s2-french.js" }
                  ]
                }
              ]
            }
          ]
        },
        {
          "id": "uni-y4",
          "title": "السنة الرابعة",
          "semesters": [
            {
              "id": "uni-y4-s1",
              "title": "الفصل الأول",
              "courses": [
                {
                  "id": "uni-y4-s1-dirasat-nahwiya",
                  "title": "دراسات نحوية معاصرة",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s1-dirasat-nahwiya.js",
                  "summary": "مناهج البحث النحويّ المعاصر وتيسير النحو وتقاطعه مع اللسانيات الحديثة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y4-s1-adab-mamluki",
                  "title": "الأدب المملوكي",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s1-adab-mamluki.js",
                  "summary": "الشعر والنثر والموسوعات الأدبيّة وخصائص التعبير في العصر المملوكيّ.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y4-s1-shir-hadith",
                  "title": "الشعر العربي الحديث",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s1-shir-hadith.js",
                  "summary": "حركات التجديد في الشعر العربيّ الحديث من الإحياء والرومانسية إلى الشعر الحرّ.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y4-s1-naqd-hadith",
                  "title": "النقد العربي الحديث",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s1-naqd-hadith.js",
                  "summary": "تطوّر النقد العربيّ في العصر الحديث ومدارسه وأبرز نقّاده وقضاياه.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y4-s1-adab-alamiya",
                  "title": "آداب عالمية",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s1-adab-alamiya.js",
                  "summary": "دراسة روائع الأدب العالميّ والتيارات الأدبيّة الكبرى عبر العصور.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y4-s1-foreign",
                  "title": "اللغة الأجنبية",
                  "isElective": true,
                  "summary": "مقرّر يضمّ فرعين اختياريين؛ يختار الطالب أحدهما وفق تخصّصه.",
                  "badges": ["فرعان اختياريان"],
                  "branches": [
                    { "id": "uni-y4-s1-english", "title": "اللغة الإنكليزية", "status": "soon", "dataFile": "data/uni-y4-s1-english.js" },
                    { "id": "uni-y4-s1-french", "title": "اللغة الفرنسية", "status": "soon", "dataFile": "data/uni-y4-s1-french.js" }
                  ]
                }
              ]
            },
            {
              "id": "uni-y4-s2",
              "title": "الفصل الثاني",
              "courses": [
                {
                  "id": "uni-y4-s2-adab-uthmani",
                  "title": "الأدب العثماني",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s2-adab-uthmani.js",
                  "summary": "ملامح الشعر والنثر في العصر العثمانيّ وممهّدات النهضة الأدبيّة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y4-s2-nathr-hadith",
                  "title": "النثر العربي الحديث",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s2-nathr-hadith.js",
                  "summary": "تطوّر فنون النثر الحديث: المقالة والقصة القصيرة والرواية والمسرح.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y4-s2-adab-muqaran",
                  "title": "الأدب المقارن",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s2-adab-muqaran.js",
                  "summary": "العلاقات الأدبيّة بين الآداب العالميّة ومفاهيم التأثير والتأثّر والترجمة.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y4-s2-ittijahat-naqdiya",
                  "title": "الاتجاهات النقدية",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s2-ittijahat-naqdiya.js",
                  "summary": "المناهج النقديّة المعاصرة: البنيوية والأسلوبية والسيميائية والتفكيكيّة ونظريات التلقي.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y4-s2-ilm-jamal",
                  "title": "علم الجمال",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s2-ilm-jamal.js",
                  "summary": "فلسفة الجمال والفنّ وتاريخ النظريات الجماليّة وعلاقتها بالتذوّق الأدبيّ.",
                  "badges": ["قريبًا"]
                },
                {
                  "id": "uni-y4-s2-tarikh-uthmani-hadith",
                  "title": "تاريخ العصر العثماني والحديث",
                  "status": "soon",
                  "dataFile": "data/uni-y4-s2-tarikh-uthmani-hadith.js",
                  "summary": "التحوّلات التاريخيّة والسياسيّة والثقافيّة في العصر العثمانيّ والعصر الحديث.",
                  "badges": ["قريبًا"]
                }
              ]
            }
          ]
        }
      ]
    }
  ]
};
