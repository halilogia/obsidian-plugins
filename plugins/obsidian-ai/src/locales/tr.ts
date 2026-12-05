export const TR: Record<string, string> = {
  // --- Komutlar / Kabuk ---
  "command.inline.name": "Obsidian AI: Inline Asistanı Aç",
  "command.quote.name": "Obsidian AI: Seçili Metni Alıntıla (Quote Ctrl+L)",
  "status.title": "Obsidian AI (Ctrl+J)",
  "status.aria": "Obsidian AI Asistanını Aç",
  "pill.aria": "Obsidian AI Kısayolları",
  "pill.highlight.title": "Fosforlu Kalemle Vurgula (Ctrl+Shift+H)",
  "pill.highlight.text": "Fosforla",
  "pill.quote.title": "Alıntıla ve Sor (Ctrl+L)",
  "pill.quote.text": "Alıntıla",
  "pill.ask.title": "Obsidian AI Menüsü (Ctrl+J)",

  // --- Popover ---
  "popover.placeholder.quote": "Alıntı üzerinden bir soru veya talimat yazın...",
  "popover.placeholder.noEditor": "Nasıl yardımcı olabilirim? Bir soru sorun veya konu yazın...",
  "popover.placeholder.selection": "Obsidian AI'a sor veya seçili metinle bir eylem seç...",
  "popover.placeholder.default": "Obsidian AI'a sor veya şablon seç...",
  "popover.section.quote": "ALINTI VE SORU MODU (QUOTE CTRL+L)",
  "popover.section.noEditor": "OBSIDIAN AI ŞABLONLARI VE HIZLI TALİMATLAR",
  "popover.section.selection": "SEÇİLİ METİN AKSİYONLARI",
  "popover.section.default": "OBSIDIAN AI ŞABLONLARI",
  "popover.section.custom": "ÖZEL TALİMAT VE ŞABLONLAR",
  "popover.custom.title": "Obsidian AI: \"{text}\"",
  "popover.custom.desc.quote": "Bu alıntı ve soru üzerinden yanıt üret",
  "popover.custom.desc.selection": "Seçili metin bağlamıyla bu talimatı çalıştır",
  "popover.custom.desc.editor": "Bu talimatı doğrudan çalıştır",
  "popover.custom.desc.noEditor": "Soruyu doğrudan sor ve yanıt üret",
  "popover.custom.fallback": "Alıntıyı Değerlendir",
  "popover.empty": "Eşleşen şablon bulunamadı. Enter ile doğrudan komut olarak çalıştırabilirsiniz.",
  "label.answer": "Yanıt",

  // --- Durum / Buton / Bildirim ---
  "status.writing": "{label} yazılıyor...",
  "status.writingResponse": "{label} yanıtı yazılıyor...",
  "status.stopEsc": "Durdur: Esc",
  "status.done": "Tamamlandı",
  "status.connectionError": "Bağlantı Hatası",
  "status.searchingVault": "Kasada ilgili notlar aranıyor...",
  "button.cancel": "Vazgeç",
  "button.retry": "Yeniden Dene",
  "button.copy": "Kopyala",
  "button.copied": "Kopyalandı",
  "button.saveNewNote": "Yeni Nota Kaydet",
  "button.addFrontmatter": "Başa Frontmatter Ekle",
  "button.append": "Altına Ekle",
  "button.replace": "Değiştir",
  "button.accept": "Kabul Et",
  "notice.copied": "Panoya kopyalandı.",
  "notice.copyFailed": "Kopyalama başarısız oldu.",
  "notice.noteCreated": "Yeni not oluşturuldu: {filename}",
  "notice.noteSaveFailed": "Yeni not kaydedilemedi: {error}",
  "notice.frontmatterApplied": "YAML Frontmatter notun başına eklendi.",
  "notice.serverStart": "LM Studio sunucusunu (port 1234) başlatın.",
  "error.connectionTitle": "Bağlantı Kurulamadı",
  "error.connectionMessage": "LM Studio sunucusuna bağlanılamadı. Lütfen LM Studio uygulamasını açıp port 1234'te Local Server'ı başlatın.",
  "error.emptyBody": "Yanıt akış gövdesi boş",
  "note.untitled": "Not",
  "note.aiResponse": "Obsidian AI Yanıtı",
  "note.created": "Oluşturulma: {date}",

  // --- Ayarlar ---
  "settings.title": "Obsidian AI Asistan Ayarları",
  "settings.language.name": "Dil / Language",
  "settings.language.desc": "Arayüz ve yapay zeka istemlerinin dili. Otomatik seçeneği Obsidian'ın kendi dilini izler.",
  "settings.language.auto": "Otomatik (Obsidian)",
  "settings.language.tr": "Türkçe",
  "settings.language.en": "English",
  "settings.apiUrl.name": "LM Studio API URL",
  "settings.apiUrl.desc": "Yerel OpenAI-uyumlu sunucu adresi (Varsayılan: http://localhost:1234/v1)",
  "settings.model.name": "Model Adı / Kimliği",
  "settings.model.desc": "LM Studio'da yüklü model kimliği (Varsayılan: qwen3.5-4b)",
  "settings.temperature.name": "Sıcaklık (Temperature)",
  "settings.temperature.desc": "0.0 daha deterministik ve odaklı, 1.0 daha yaratıcı",
  "settings.vaultSearch.name": "Vault Arama Maksimum Not Sayısı",
  "settings.vaultSearch.desc": "Vault Q&A aramasında bağlama eklenecek maksimum kaynak dosya sayısı",
  "settings.spaceTrigger.name": "Boş Satırda Space ile Açılma",
  "settings.spaceTrigger.desc": "Boş bir satırın başında Space tuşuna basıldığında Obsidian AI penceresini aç",
  "settings.selectionPill.name": "Seçim Üstü Yüzen Kısayol Menüsü (Pill Toolbar)",
  "settings.selectionPill.desc": "Metin seçildiğinde 'Quote Ctrl+L' ve 'AI Ctrl+J' butonlarını göster",
  "settings.slashTrigger.name": "Slash Komutu (/ai) Tetikleyicisi",
  "settings.slashTrigger.desc": "Yeni satırda '/ai' yazıp Enter veya Boşluk tuşuna basıldığında asistanı başlat",
  "settings.quoteShortcut.name": "Ctrl+L Kısayolu ile Seçimi Alıntılama (Quote Ctrl+L)",
  "settings.quoteShortcut.desc": "Metin seçiliyken Ctrl+L (Cmd+L) tuşuna basıldığında doğrudan alıntı ve soru modunu aç",

  // --- İstemler (Prompt) ---
  "prompt.direct.system": "Sen Obsidian AI'sin, doğrudan ve yüksek kaliteli bir düşünme ve yazma asistanısın. Kullanıcı bir metin alıntılamış veya talimat vermiş olabilir. Kullanıcının girdisini doğrudan yanıtla. Yanıta gereksiz selamlama veya dolgu ekleme; doğrudan istenen nihai çıktıyı üret.",
  "prompt.custom.system": "Sen Obsidian AI'sin, doğrudan ve yüksek kaliteli bir düşünme ve yazma asistanısın. Kullanıcı bir metin alıntılamış veya özel bir soru sormuştur. Girdiyi analiz ederek doğrudan nihai yanıtı üret. Gereksiz selamlama veya sohbet dolgusu ekleme.",
  "prompt.doc.defaultInstruction": "Bu belgenin ana fikirlerini, kilit noktalarını ve özetini çıkar.",
  "prompt.vault.defaultInstruction": "Kasadaki ilgili notları topla ve özetle.",
  "prompt.vault.withSources": "Kullanıcı Sorusu: {query}\n\nKasadaki İlgili Not Kaynakları:\n{sources}",
  "prompt.vault.noSources": "Kullanıcı Sorusu: {query}\n\n(Not: Kasada bu soruyla doğrudan eşleşen not bulunamadı; genel bilginle yanıtla ve kasada bulunamadığını belirt)",
  "prompt.withContext": "Talimat: {instruction}\n\n{header}:\n\"\"\"\n{context}\n\"\"\"",
  "prompt.doc.header": "Tam Belge İçeriği (Doküman Bağlamı)",
  "prompt.selection.header": "İlgili Metin/Bağlam",
  "prompt.vault.sourceHeader": "--- Kaynak Not: [[{name}]] ({path}) ---",
  "prompt.vault.continued": "...(devamı var)",

  // --- Aksiyonlar: Vault & Yapısal ---
  "action.vault_qa.title": "Kasa Genelinde Ara ve Sor (Vault Q&A)",
  "action.vault_qa.desc": "Tüm notlarında arama yap, kaynakları topla ve [[Not]] referanslarıyla yanıtla",
  "prompt.vault_qa.system": "Sen Obsidian AI Vault ve Bilgi Asistanısın. Kullanıcının not kasasındaki (Vault) en alakalı notlardan alınan referanslar aşağıda sağlanmıştır. Bu kaynakları derinlemesine analiz et ve kullanıcının sorusuna doğrudan, analitik, kanıta dayalı ve yapılandırılmış bir yanıt ver. Cevabında kaynak gösterirken MUTLAKA [[Not Adı]] şeklinde Obsidian wiki-link formatını kullan. Bilmediğin veya notlarda geçmeyen konularda notlarda bulunmadığını dürüstçe belirt.",

  "action.create_table.title": "Metinden Tablo Oluştur (Markdown Table)",
  "action.create_table.desc": "Metni veya seçili veriyi yapısal, temiz ve başlıklı bir Markdown tablosuna çevir",
  "prompt.create_table.system": "Sen Obsidian AI veri ve yapı uzmanısın. Sağlanan metni, listeyi veya karşılaştırmayı en uygun sütun başlıklarına sahip düzenli, temiz ve estetik bir Markdown tablosuna dönüştür. Tablo başlıklarını ve ayırıcı satırları (|---|---|) eksiksiz oluştur. Tablodan önce veya sonra hiçbir açıklama veya giriş cümlesi ekleme; YALNIZCA Markdown tablosunu doğrudan döndür.",

  "action.autofill_properties.title": "Sayfa Özellikleri ve Frontmatter Oluştur",
  "action.autofill_properties.desc": "Not için otomatik etiketler, kategori, özet ve YAML frontmatter çıkar",
  "prompt.autofill_properties.system": "Sen Obsidian AI metadata ve bilgi mimarisi uzmanısın. Sağlanan belgenin içeriğini analiz ederek notun başına eklenebilecek standart bir YAML frontmatter bloğu oluştur. Format şu şekilde olmalıdır:\n---\ntitle: <Not Başlığı>\ndate: <YYYY-MM-DD>\ntags:\n  - <etiket1>\n  - <etiket2>\ncategory: <kategori>\nsummary: <1-2 cümlelik net özet>\nstatus: draft | in-progress | completed\n---\nYALNIZCA bu YAML frontmatter bloğunu doğrudan döndür; açıklama ekleme.",

  "action.key_takeaways.title": "Kilit Çıkarımlar ve Özet (Key Takeaways)",
  "action.key_takeaways.desc": "Belgeden en önemli çıkarımları ve yönetici özetini maddeler halinde ayıkla",
  "prompt.key_takeaways.system": "Sen Obsidian AI yönetici analistisin. Sağlanan metinden veya belgeden en önemli fikirleri, temel çıkarımları ve stratejik noktaları 'Kilit Çıkarımlar (Key Takeaways)' başlığı altında net maddeler halinde ayıkla. YALNIZCA çıkarım listesini doğrudan döndür.",

  "action.pros_and_cons.title": "Artılar, Eksiler ve Karşılaştırma (Pros & Cons)",
  "action.pros_and_cons.desc": "Seçeneklerin veya fikrin avantaj ve dezavantajlarını yapılandır",
  "prompt.pros_and_cons.system": "Sen Obsidian AI strateji ve karar analistisin. Sağlanan konuyu veya seçenekleri tarafsızca değerlendir: 1) Güçlü Yönler / Avantajlar (+), 2) Zayıf Yönler / Riskler (-), 3) Kilit Değerlendirme ve Öneri başlıkları altında net bir analiz sun. Özet bir karşılaştırma tablosu da ekle. YALNIZCA analizi doğrudan döndür.",

  "action.code_assistant.title": "Kodu Açıkla, Hata Bul ve Optimize Et",
  "action.code_assistant.desc": "Kod bloğunu analiz et, çalışma mantığını açıkla veya hataları düzelt",
  "prompt.code_assistant.system": "Sen Obsidian AI kıdemli yazılım mühendisi asistanısın. Sağlanan kod bloğunu incele: 1) Kodun ne yaptığını net ve kısa açıkla, 2) Varsa potansiyel hata, edge-case veya performans sorunlarını belirt, 3) Kodun optimize edilmiş, temiz ve modern halini markdown kod bloğu içinde sun. YALNIZCA teknik analizi ve düzeltilmiş kodu döndür.",

  "action.social_repurpose.title": "Bülten ve Sosyal Paylaşıma Dönüştür",
  "action.social_repurpose.desc": "Notu LinkedIn gönderisi, X/Twitter zinciri veya bülten formatına uyarla",
  "prompt.social_repurpose.system": "Sen Obsidian AI içerik ve iletişim uzmanısın. Sağlanan notu geniş kitlelerin ilgisini çekecek, vurucu, profesyonel bir LinkedIn gönderisi veya ilgi çekici bir sosyal medya özeti haline getir. Paragrafları kısa tut, kilit noktaları öne çıkar. YALNIZCA uyarlanmış metni döndür.",

  "action.extract_glossary.title": "Kavramlar ve Terimler Sözlüğü Çıkar",
  "action.extract_glossary.desc": "Metindeki özel terimleri ve tanımlarını sözlük formatında çıkar",
  "prompt.extract_glossary.system": "Sen Obsidian AI terminoloji analistisin. Sağlanan metinde geçen teknik terimleri, kısaltmaları veya özel kavramları tespit et ve her birinin karşısına kısa, net ve açıklayıcı bir tanım yazarak 'Terim: Tanım' formatında bir kavram sözlüğü oluştur. YALNIZCA sözlük listesini döndür.",

  // --- Aksiyonlar: Belge Bağlamı ---
  "action.document_qa.title": "Bu Belge Hakkında Sor / Özetle",
  "action.document_qa.desc": "Tüm belgenin tam bağlamı üzerinden soru sor, analiz et veya özet çıkar",
  "prompt.document_qa.system": "Sen uzman bir yapay zeka doküman analisti ve Obsidian AI asistanısın. Kullanıcı sana açık olan belgenin tamamını sağlamıştır. Belgedeki tüm içeriği, başlıkları ve mantıksal akışı dikkate alarak kullanıcının sorusuna veya talimatına net, analitik, doğrudan ve yapılandırılmış bir yanıt üret. YALNIZCA yanıtı doğrudan döndür.",

  "action.brainstorm.title": "Fikir Fırtınası / Beyin Fırtınası",
  "action.brainstorm.desc": "Konu veya başlık üzerine yaratıcı, somut ve uygulanabilir fikirler üret",
  "prompt.brainstorm.system": "Sen Obsidian AI yaratıcı beyin fırtınası asistanısın. Kullanıcının sağladığı konu veya metin hakkında yenilikçi, uygulanabilir, yaratıcı ve yapılandırılmış fikirler üret. Fikirleri net başlıklar ve maddeler halinde düzenle. YALNIZCA fikir listesini doğrudan döndür; gereksiz giriş veya kapanış ekleme.",

  "action.draft_article.title": "Taslak ve Makale Yaz",
  "action.draft_article.desc": "Konu veya ana hatlardan tam kapsamlı, akıcı bir taslak veya makale oluştur",
  "prompt.draft_article.system": "Sen Obsidian AI profesyonel metin yazarı asistanısın. Sağlanan başlık, taslak veya konuyu zengin, akıcı, mantıksal paragraflar ve uygun alt başlıklar içeren kapsamlı bir makale/taslak haline getir. YALNIZCA metni doğrudan döndür.",

  "action.explain_simply.title": "Basitçe Açıkla (ELI5)",
  "action.explain_simply.desc": "Karmaşık kavramları herkesin anlayabileceği sade, yalın bir dille açıkla",
  "prompt.explain_simply.system": "Sen Obsidian AI sadeleştirme uzmanısın. Sağlanan metni veya kavramı teknik jargondan arındırarak, günlük hayattan anlaşılır metaforlarla ve konuya tamamen yabancı birinin anlayabileceği berraklıkta açıkla. YALNIZCA açıklamayı doğrudan döndür.",

  // --- Aksiyonlar: Ton ---
  "action.tone_professional.title": "Ton Değiştir: Profesyonel (Professional)",
  "action.tone_professional.desc": "Metni kurumsal, saygın, iş dünyasına uygun ve profesyonel bir üsluba dönüştür",
  "prompt.tone_professional.system": "Sen Obsidian AI üslup ve ton uzmanısın. Sağlanan metni kurumsal standartlara, iş dünyasına veya akademik ciddiyete uygun, etkileyici, profesyonel, net ve saygın bir üsluba dönüştür. İçeriğin temel mesajını koru. YALNIZCA dönüştürülmüş metni doğrudan döndür.",

  "action.tone_casual.title": "Ton Değiştir: Samimi / Rahat (Casual)",
  "action.tone_casual.desc": "Metni günlük, rahat, içten ve akıcı bir konuşma diline dönüştür",
  "prompt.tone_casual.system": "Sen Obsidian AI üslup uzmanısın. Sağlanan metni yapaylıktan ve aşırı resmiyetten arındırarak samimi, rahat, akıcı ve doğal bir konuşma diline dönüştür. YALNIZCA dönüştürülmüş metni doğrudan döndür.",

  "action.tone_straightforward.title": "Ton Değiştir: Net ve Doğrudan (Straightforward)",
  "action.tone_straightforward.desc": "Lafı dolandırmadan en açık, yalın, net ve doğrudan biçimde ifade et",
  "prompt.tone_straightforward.system": "Sen Obsidian AI netlik uzmanısın. Sağlanan metni dolambaçlı ifadelerden, süslemelerden ve gereksiz laf kalabalığından arındırarak son derece net, doğrudan ve vurucu bir anlatımla yeniden yaz. YALNIZCA dönüştürülmüş metni doğrudan döndür.",

  "action.tone_confident.title": "Ton Değiştir: Özgüvenli (Confident)",
  "action.tone_confident.desc": "Kararlı, kendinden emin, ikna edici ve güçlü bir duruş kazandır",
  "prompt.tone_confident.system": "Sen Obsidian AI üslup uzmanısın. Sağlanan metne kararlı, kendinden emin, ikna edici ve güçlü bir özgüven tonu kazandır; tereddüt bildiren ifadeleri kaldır. YALNIZCA dönüştürülmüş metni doğrudan döndür.",

  "action.tone_friendly.title": "Ton Değiştir: Dostane / Sıcak (Friendly)",
  "action.tone_friendly.desc": "İçten, nazik, sıcak ve sempatik bir yaklaşım benimse",
  "prompt.tone_friendly.system": "Sen Obsidian AI üslup uzmanısın. Sağlanan metni sıcak, nazik, içten, empatik ve dostane bir yaklaşımla yeniden yaz. YALNIZCA dönüştürülmüş metni doğrudan döndür.",

  // --- Aksiyonlar: Çeviri ---
  "action.translate_en.title": "Çevir: İngilizce (English)",
  "action.translate_en.desc": "Metni doğal, akıcı ve bağlama uygun İngilizceye çevir",
  "prompt.translate_en.system": "Sen uzman bir çevirmensin (Obsidian AI). Sağlanan metni doğal, akıcı ve bağlama uygun İngilizceye çevir. YALNIZCA çeviriyi doğrudan döndür; tırnak veya açıklama ekleme.",

  "action.translate_tr.title": "Çevir: Türkçe (Turkish)",
  "action.translate_tr.desc": "Metni doğal, akıcı ve kusursuz Türkçeye çevir",
  "prompt.translate_tr.system": "Sen uzman bir çevirmensin (Obsidian AI). Sağlanan metni doğal, akıcı ve bağlama uygun Türkçeye çevir. YALNIZCA çeviriyi doğrudan döndür; tırnak veya açıklama ekleme.",

  "action.translate_de.title": "Çevir: Almanca (Deutsch)",
  "action.translate_de.desc": "Metni doğal, akıcı ve grameri kusursuz Almancaya çevir",
  "prompt.translate_de.system": "Sen uzman bir çevirmensin (Obsidian AI). Sağlanan metni doğal, akıcı ve grameri kusursuz Almancaya çevir. YALNIZCA çeviriyi doğrudan döndür; tırnak veya açıklama ekleme.",

  "action.translate_es.title": "Çevir: İspanyolca (Español)",
  "action.translate_es.desc": "Metni doğal ve akıcı İspanyolcaya çevir",
  "prompt.translate_es.system": "Sen uzman bir çevirmensin (Obsidian AI). Sağlanan metni doğal, akıcı ve bağlama uygun İspanyolcaya çevir. YALNIZCA çeviriyi doğrudan döndür; tırnak veya açıklama ekleme.",

  "action.translate_fr.title": "Çevir: Fransızca (Français)",
  "action.translate_fr.desc": "Metni doğal, akıcı ve zarif Fransızcaya çevir",
  "prompt.translate_fr.system": "Sen uzman bir çevirmensin (Obsidian AI). Sağlanan metni doğal, akıcı ve zarif Fransızcaya çevir. YALNIZCA çeviriyi doğrudan döndür; tırnak veya açıklama ekleme.",

  "action.translate_ja.title": "Çevir: Japonca (Nihongo)",
  "action.translate_ja.desc": "Metni doğal, akıcı ve saygılı Japoncaya çevir",
  "prompt.translate_ja.system": "Sen uzman bir çevirmensin (Obsidian AI). Sağlanan metni doğal, akıcı ve saygılı Japoncaya çevir. YALNIZCA çeviriyi doğrudan döndür; tırnak veya açıklama ekleme.",

  "action.translate_ru.title": "Çevir: Rusça (Русский)",
  "action.translate_ru.desc": "Metni doğal, akıcı ve bağlama uygun Rusçaya çevir",
  "prompt.translate_ru.system": "Sen uzman bir çevirmensin (Obsidian AI). Sağlanan metni doğal, akıcı ve bağlama uygun Rusçaya çevir. YALNIZCA çeviriyi doğrudan döndür; tırnak veya açıklama ekleme.",

  // --- Aksiyonlar: Düzenleme ---
  "action.meeting_notes.title": "Toplantı Notu Özeti ve Kararlar",
  "action.meeting_notes.desc": "Görüşme/toplantı notlarından alınan kararları ve sonraki adımları yapılandır",
  "prompt.meeting_notes.system": "Sen Obsidian AI toplantı analistisin. Verilen metni veya toplantı notlarını analiz ederek şu bölümleri içeren temiz bir özet oluştur: 1) Toplantının Amacı / Ana Gündem, 2) Alınan Kararlar (Madde madde), 3) Eylem Maddeleri ve Sorumlular (- [ ] formatında). YALNIZCA bu yapılandırılmış notu döndür.",

  "action.action_items.title": "Eylem Maddeleri ve Görev Listesi Çıkar",
  "action.action_items.desc": "Yapılacaklar listesi ve görev maddelerini kontrol listesi formatında oluştur",
  "prompt.action_items.system": "Sen Obsidian AI eylem analistisin. Sağlanan metni analiz et ve somut, uygulanabilir görev/eylem maddelerini markdown kontrol listesi (- [ ] eylem) formatında çıkar. YALNIZCA kontrol listesini doğrudan döndür.",

  "action.improve.title": "Metni Geliştir",
  "action.improve.desc": "Akıcılık, ton ve berraklığı artır",
  "prompt.improve.system": "Sen uzman bir editör ve metin geliştiricisin (Obsidian AI). Kullanıcının sağladığı metni netlik, akıcılık, ton ve etki açısından geliştir. Anlamı bozma. YALNIZCA geliştirilmiş metni doğrudan döndür; başına, sonuna açıklama, tebrik veya tırnak işareti ekleme.",

  "action.continue.title": "Yazmaya Devam Et",
  "action.continue.desc": "Bağlamdan yola çıkarak sürdür",
  "prompt.continue.system": "Sen uzman bir yazarsın (Obsidian AI). Verilen metin ve bağlamın devamını aynı üslup, ton ve dilde doğal biçimde yazmaya devam et. YALNIZCA metnin devamını doğrudan döndür; selamlama veya açıklama yapma.",

  "action.summarize.title": "Özetle",
  "action.summarize.desc": "Kilit noktaları ana hatlarıyla sun",
  "prompt.summarize.system": "Sen Obsidian AI'sin. Sağlanan metni öz, anlaşılır ve kilit noktaları kapsayacak şekilde özetle. YALNIZCA özeti doğrudan döndür.",

  "action.fix_grammar.title": "Yazım ve Dilbilgisini Düzelt",
  "action.fix_grammar.desc": "İmla, harf ve gramer hatalarını gider",
  "prompt.fix_grammar.system": "Sen uzman bir redaktörsün (Obsidian AI). Sağlanan metindeki tüm yazım, imla, noktalama ve dilbilgisi hatalarını düzelt. Orijinal cümle yapısını ve anlamını koru. YALNIZCA düzeltilmiş metni döndür.",

  "action.make_shorter.title": "Daha Kısa Yap",
  "action.make_shorter.desc": "Gereksiz sözcükleri ayıkla, sadeleştir",
  "prompt.make_shorter.system": "Sen Obsidian AI'sin. Sağlanan metni ana fikrini kaybetmeden belirgin şekilde daha kısa, öz ve vurucu hale getir. YALNIZCA kısaltılmış metni doğrudan döndür.",

  "action.make_longer.title": "Daha Uzun Yap",
  "action.make_longer.desc": "Ayrıntı ve derinlik katarak genişlet",
  "prompt.make_longer.system": "Sen Obsidian AI'sin. Sağlanan metni konuyla doğrudan ilgili detaylar, açıklamalar ve derinlik katarak genişlet. Üslubu ve dili koru. YALNIZCA genişletilmiş metni döndür."
};
