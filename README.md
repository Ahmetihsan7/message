# Yanyana — mesajlaşma uygulaması

Yanyana, Android telefonlara ana ekrandan eklenebilen bir mesajlaşma uygulamasıdır (PWA). Kullanıcılar e-posta ve şifreyle hesap açar; kullanıcı adıyla birbirlerini bulup özel sohbet başlatabilir veya grup oluşturabilir. Mesajlar Supabase üzerinden gerçek zamanlı iletilir.

## Uygulamayı kullanıma açma

Uygulama APK değildir; Android Chrome'dan kurulabilen bir PWA'dır. Arkadaşına tek bir bağlantı gönderebilmek ve onun doğrudan hesap açabilmesi için uygulama HTTPS üzerinden yayınlanmalı ve Supabase bağlantısı `config.js` dosyasına bir kez eklenmelidir.

### 1. Supabase projesi

1. [supabase.com](https://supabase.com) üzerinden bir hesap ve yeni proje oluşturun.
2. Projede **SQL Editor → New query** sayfasını açın. Sırasıyla `supabase.sql`, `kullanici-adi-gorunumu.sql`, `profil-fotografi-guncelleme.sql`, `okundu-yaziyor-guncelleme.sql`, `medya-guncelleme.sql`, `yanit-tepki-guncelleme.sql`, `bildirim-guncelleme.sql`, `mesaj-duzenleme-guncelleme.sql` ve `avatar-fotograflari-kisit-guncelleme.sql` dosyalarını ayrı sorgularda çalıştırın.
3. **Authentication → Providers** bölümünde **Email** sağlayıcısının etkin olduğunu doğrulayın. E-posta doğrulaması açıksa yeni kullanıcıların gelen bağlantıya tıklaması gerekir.
4. **Authentication → URL Configuration** bölümünde yayınladığınız HTTPS adresini **Site URL** ve izin verilen yönlendirme adreslerine ekleyin.
5. **Project Settings → API** sayfasından **Project URL** ve **Publishable key** (eski arayüzde `anon`/`anon public`) bilgilerini alın. `service_role` veya `secret` anahtarlarını kullanmayın ya da paylaşmayın.
6. `supabase/functions/yanyana-push/index.ts` fonksiyonunu Supabase Edge Functions'a `yanyana-push` adıyla yükleyin. Fonksiyon için gateway JWT doğrulamasını kapatın: fonksiyon kullanıcı isteğinde oturumu, veritabanı isteğinde ise Vault'taki gizli anahtarı ayrıca doğrular. VAPID anahtarları ilk kullanımda Vault'ta oluşturulur; özel anahtarı istemciye veya Git'e eklemeyin.

### 2. Uygulamayı bağlama ve yayınlama

1. VS Code'da `config.js` dosyasını açın. Boş tırnakların arasına Project URL'yi ve Publishable key'i yapıştırıp kaydedin. Örnek:

   ```js
   window.YANYANA_CONFIG = {
     url: "https://proje-kimligi.supabase.co",
     key: "sb_publishable_..."
   };
   ```

   Publishable key tarayıcı uygulamaları için tasarlanmış herkese açık anahtardır; `secret`/`service_role` kullanmayın.
2. Bu klasördeki dosyaları GitHub Pages, Netlify veya Vercel gibi statik site hizmetinde HTTPS üzerinden yayınlayın. `config.js` dahil tüm uygulama dosyalarını birlikte yükleyin.
3. Yayınlanan adresi Supabase **Authentication → URL Configuration** bölümünde Site URL ve izin verilen yönlendirme adreslerine ekleyin.
4. Android'de Chrome ile bu adresi açıp **Uygulamayı yükle** veya **Ana ekrana ekle** seçeneğini kullanın. Uygulama artık yeni ziyaretçiye doğrudan hesap oluşturma ekranını gösterir.

## Sohbet başlatma

- **Hesap oluştur:** Kullanıcı adı, e-posta ve şifre ile kayıt olun. Sohbetlerde kullanıcı adı `@` olmadan gösterilir; `@` yalnızca kullanıcı adı giriş alanında görünür. Kullanıcı adı küçük harf, rakam ve alt çizgiyle 3–24 karakter olabilir.
- **Özel sohbet:** Sol taraftaki aramada kullanıcı adının en az iki karakterini yazın ve çıkan kişiye dokunun.
- **Grup sohbeti:** `+` düğmesine dokunun, grup adını yazın, kullanıcıları arayıp seçin ve grubu oluşturun.
- **Davet kodu:** Grup sohbetinde **Davet et** ile kodu kopyalayın. Davet alan kişi hesabını açtıktan sonra **Davet koduyla gruba katıl** bölümünden katılabilir.
- **Arkadaşını bağlantıyla davet et:** **Ayarlar → Arkadaşını davet et** sana özel bir bağlantı oluşturur. Arkadaşın bağlantıyı açıp hesap oluşturduğunda ikinizin özel sohbeti otomatik açılır. Telefonun paylaşım menüsünden bağlantıyı WhatsApp veya SMS ile gönderebilirsin.
- **Okundu ve yazıyor:** Bir mesajın yanındaki mor çift tik, özel sohbette karşı tarafın, grupta ise mesaj gönderildiğinde grupta olan diğer tüm üyelerin mesajı gördüğünü gösterir. İşaret yalnızca mesaj sohbet ekranında görünürken ve uygulama ön plandayken kaydedilir. Sohbet açıkken karşı taraf yazıyorsa adıyla birlikte “yazıyor” görünür.
- **Bağlantı:** Uygulamaya geri döndüğünüzde sohbet listesi ve açık sohbet yenilenir. Canlı bağlantı kesilirse uygulama yeniden bağlanmayı dener; bağlantı kurulunca uyarı kaybolur.
- **Yanıtlar ve tepkiler:** Mesajı sağa veya sola kaydırarak ya da yanıt düğmesiyle yanıtlayın. Mesaj kutusundaki emoji düğmesi yüz, kalp, doğa, el, yiyecek ve eğlence kategorilerini açar; seçtiğiniz emoji yazdığınız mesaja eklenir. Yalnızca emojilerden oluşan mesajlar daha büyük görünür. Mesajın emoji tepki düğmesiyle tepki verin; başka emojiler için telefon klavyesini de kullanabilirsiniz. Kendi tepkinize tekrar dokunarak kaldırabilirsiniz. Her kişi bir mesaja bir emoji bırakabilir.
- **Mesaj düzenleme:** Kendi mesajınıza veya altındaki **Düzenle** düğmesine dokunup metni değiştirin ve kaydedin. Düzenlenen mesajlarda herkesin görebileceği **Düzenlendi** işareti görünür.
- **Sohbet içinde arama:** Sohbet başlığındaki büyüteçten kelime veya ifadeyi arayın. Sonuç sayısı gösterilir; önceki ve sonraki düğmeleriyle eşleşen mesajlar arasında kronolojik sırada gezebilirsiniz.
- **Metin seçimi:** Sohbette gönderilmiş mesajların metni seçilmez veya kopyalanmaz; mesaj yazma ve düzenleme alanlarında seçim kullanılabilir.
- **Bildirimler:** **Ayarlar → Bildirimler** bölümünden her telefonda izni verin. Uygulama ekranda görünürken bildirim gösterilmez; arka planda veya kapalıyken yeni mesaj bildirimleri yalnızca “Yeni mesajın var” yazar. Çıkış yapıldığında o cihazın aboneliği kaldırılır. Bildirim teslimi telefon, tarayıcı, ağ ve servis kotalarına bağlıdır.
- **Yazım düzeltme:** Mesaj alanı Türkçe otomatik düzeltme ve yazım denetimini destekleyen klavyeleri kullanır. Düzeltmenin çalışması için telefon klavyesinde Türkçe ve otomatik düzeltme açık olmalıdır; davranış klavyeye ve tarayıcıya göre değişebilir.
- **Profil fotoğrafı:** **Ayarlar → Hesabım** bölümünden orman, dağ gölü, köpek, kedi veya araba fotoğraflarından birini seçebilir, baş harfinizi kullanabilir ya da JPG, PNG veya WebP fotoğrafınızı (en fazla 5 MB) yükleyebilirsiniz. Fotoğrafınız sohbetlerde görünür ve yüklediğiniz profil resmi herkese açık depolamada tutulur.
- **Görünüm:** Ana menüdeki **Ayarlar** simgesinden hesap bilgilerinizi görebilir, kullanıcı adınızı, profil fotoğrafınızı, yazı tipini ve boyutunu değiştirebilirsiniz. Sohbetin sağ üstündeki **üç nokta** ile o sohbetin arka planını ve gelen/gönderilen mesaj renklerini ayrı ayrı seçebilirsiniz. Renkler sohbet başına ve yalnızca bu cihazda saklanır.
- **Uygulama modu:** Adres çubuğunu gizlemek için Chrome menüsünden **Uygulamayı yükle** seçeneğini kullanın ve yeni Yanyana simgesinden açın. Açılışta mavi gözlü sarışın genç sağdan gelip telefonu kulağına götürür; siyah saçlı arkadaşı soldan gelip yanında, aralarında boşluk kalacak şekilde durur. Ana ekrana eklenmiş bir tarayıcı kısayolu adres çubuğunu göstermeye devam edebilir.
- **Fotoğraf, video ve ses:** Galeri düğmesiyle fotoğraf veya video seçin; kamera düğmesi fotoğraf, video kamerası düğmesi video çeker. Videoyu gönderimden önce önizleyebilir, sohbette oynatıp duraklatabilirsiniz. Fotoğrafı açmak için dokunun; + ve − ile yakınlaştırın veya uzaklaştırın. Gönderilmiş fotoğraf veya videoya basılı tutup **Galeriye kaydet** seçeneğini kullanın. Mikrofona dokunarak kayıt başlatıp aynı düğmeyle bitirin. Dosya başına sınır fotoğraf ve seste 10 MB, videoda 50 MB; ses kaydı başına sınır 2 dakikadır. Kamera ve mikrofon için cihaz izni gerekebilir.
- **Başka uygulamadan paylaşma:** Android'de yüklü Yanyana'yı paylaşım menüsünde seçin; ardından mevcut sohbetlerden birine dokunup önizlenen içeriği gönderin. Metin, bağlantı ve bir fotoğraf veya video desteklenir. Fotoğraf en fazla 10 MB, video 50 MB olabilir. Paylaşım geçici olarak cihazda tutulur ve gönderim alanına alınınca silinir; kullanılmayan içerik 24 saat sonra geçersizdir. Chrome'un yeni paylaşım hedefini kaydetmesi zaman alabilir; gerekirse uygulamayı yeniden yükleyin.
- **Fotoğraf düzenleme:** Bir fotoğraf seçtikten sonra önizlemedeki **Düzenle** düğmesiyle renkli kalemle çizim yapabilir, hazır veya klavyeden seçtiğiniz emojileri fotoğrafa dokunarak ekleyebilir ve son işlemi geri alabilirsiniz. **Hazır** değişiklikleri gönderilecek fotoğrafa uygular; **Vazgeç** önceki fotoğrafı korur. Düzenlenen fotoğraflar en fazla 2048 piksele küçültülür; GIF düzenlenirse yalnızca ilk karesi gönderilir.

## Mevcut uygulamayı güncelleme

1. Supabase SQL Editor'de `kullanici-adi-gorunumu.sql`, `profil-fotografi-guncelleme.sql`, `okundu-yaziyor-guncelleme.sql`, `medya-guncelleme.sql`, `yanit-tepki-guncelleme.sql`, `bildirim-guncelleme.sql`, `mesaj-duzenleme-guncelleme.sql` ve son olarak `avatar-fotograflari-kisit-guncelleme.sql` dosyalarını sırasıyla çalıştırın. Son migration, eski avatar kısıtlamasını fotoğraf seçeneklerine izin verecek şekilde günceller ve yeniden çalıştırılabilir. Kullanıcı adı güncellemesi mevcut sohbet adlarını da eşitler; profil fotoğrafı güncellemesi avatar seçeneklerini ve depolamayı ekler; medya güncellemesi video mesajlarını ve en fazla 50 MB dosya yüklemesini etkinleştirir. Bildirimler için yukarıdaki Edge Function kurulumu da gereklidir.
2. Güncellenmiş uygulama dosyalarını Vercel'e bağlı GitHub deposuna gönderin. Vercel yeni sürümü otomatik yayınlar.
3. Uygulama açılışta yeni sürümü kontrol eder. Yeni sürüm hazırsa **Güncelle** düğmesine basın; uygulama yeniden açılır. İnternet veya indirme hatasında bağlantıyı kontrol edip **Tekrar dene** seçeneğini kullanın. Uygulama arka plandan döndüğünde de güncellemeleri kontrol eder; gönderilmemiş taslak veya devam eden işlem varsa güncellemeyi bunlar tamamlanana kadar erteler.
4. Android'in ana ekrandaki uygulama simgesini yenilemesi zaman alabilir. Yeni simge hemen görünmezse Chrome ve telefonun uygulama güncellemelerini tamamlamasını bekleyin.

Yeni bir istemci sürümü yayınlarken `sw.js` içindeki `CACHE_NAME` sürümünü artırın ve yeni uygulama dosyalarını `APP_SHELL` listesine ekleyin. Dosyaları ve servis çalışanını aynı yayınla yükleyin; aksi halde kullanıcılar eski dosyaları görmeye devam edebilir. Kurulu uygulamanın ana ekran simgesinin yenilenme zamanına Android ve Chrome karar verir; güncelleme sonrasında simgenin hemen değişmesi garanti değildir.

## Gizlilik ve sınırlar

- Supabase veritabanı kuralları yalnızca sohbet üyelerinin o odanın mesajlarını görmesine izin verir. Kullanıcı araması kullanıcı adını ve profil resmi bilgisini döndürür; e-posta adresleri aranamaz.
- Profil fotoğrafları herkese açık `yanyana-avatars` depolama alanında tutulur; fotoğraf bağlantısını bilen herkes görüntüleyebilir. Özel veya hassas fotoğraf yüklemeyin.
- Mesajlar uçtan uca şifrelenmez; Supabase proje veritabanında saklanır. Hassas bilgi göndermeyin.
- Fotoğraf, video ve sesler özel Supabase Storage alanında saklanır; sohbet üyeleri erişebilir. Kullanıcıların cihazlarına iletilen kısa süreli dosya bağlantıları süreleri dolana kadar bağlantıyı bilen kişilerce kullanılabilir. Dosyalar otomatik silinmez ve Supabase depolama/aktarım kotasını kullanır.
- Mesaj göndermek ve yeni sohbetleri görmek için internet gerekir.
- Herkesin kullanabilmesi için tek bir yayın adresi ve tek bir Supabase projesi gerekir; bütün kullanıcılar aynı uygulama bağlantısını kullanır. Hesap parolalarını veya `service_role`/`secret` anahtarlarını kimseyle paylaşmayın.
