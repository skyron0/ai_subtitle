// Content script - Her sayfada çalışır ve altyazıları gösterir

let subtitleContainer;
let originalElement;
let translationElement;
let recognition;
let isActive = false;
let settings = {
    showOriginal: true,
    fontSize: 'normal',
    highContrast: false,
    position: 'bottom',
    sourceLang: 'en',
    targetLang: 'tr'
};

// Altyazı container'ını oluştur
function createSubtitleOverlay() {
    if (subtitleContainer) return;

    // Container
    subtitleContainer = document.createElement('div');
    subtitleContainer.id = 'subtitle-overlay-container';
    subtitleContainer.className = 'hidden';

    // Wrapper
    const wrapper = document.createElement('div');
    wrapper.className = 'subtitle-wrapper';

    // Original subtitle
    originalElement = document.createElement('div');
    originalElement.className = 'subtitle-original';
    
    // Translation subtitle
    translationElement = document.createElement('div');
    translationElement.className = 'subtitle-translation';

    wrapper.appendChild(originalElement);
    wrapper.appendChild(translationElement);
    subtitleContainer.appendChild(wrapper);
    document.body.appendChild(subtitleContainer);

    console.log('✅ Altyazı overlay oluşturuldu');
}

// Altyazıları göster
function showSubtitle(original, translation) {
    if (!subtitleContainer) createSubtitleOverlay();
    
    console.log('🎬 Altyazı gösteriliyor:', { original, translation });
    
    subtitleContainer.classList.remove('hidden');

    // Orijinal metni göster
    if (settings.showOriginal && original) {
        originalElement.textContent = original;
        originalElement.classList.remove('fade-out');
        originalElement.classList.add('show');
    } else {
        originalElement.classList.remove('show');
    }

    // Çeviriyi MUTLAKA göster - boş olsa bile orijinali göster
    if (translation && translation.trim() && translation !== original) {
        // Geçerli çeviri var
        translationElement.textContent = translation;
        translationElement.classList.remove('fade-out');
        translationElement.classList.add('show');
        console.log('✅ Çeviri görüntülendi:', translation);
    } else if (original) {
        // Çeviri yok, orijinali göster
        translationElement.textContent = original + ' (çevriliyor...)';
        translationElement.classList.remove('fade-out');
        translationElement.classList.add('show');
        console.warn('⚠️ Çeviri bekleniyor, orijinal gösteriliyor');
    } else {
        console.warn('⚠️ Ne çeviri ne orijinal var!');
    }

    // Otomatik gizleme (6 saniye - optimal)
    clearTimeout(window.subtitleHideTimeout);
    window.subtitleHideTimeout = setTimeout(() => {
        originalElement.classList.add('fade-out');
        translationElement.classList.add('fade-out');
        
        setTimeout(() => {
            originalElement.classList.remove('show', 'fade-out');
            translationElement.classList.remove('show', 'fade-out');
        }, 300);
    }, 6000); // 6 saniye
}

// Ayarları uygula
function applySettings(newSettings) {
    settings = { ...settings, ...newSettings };
    
    // Font boyutu
    document.body.classList.remove('subtitle-small-text', 'subtitle-large-text');
    if (settings.fontSize === 'small') {
        document.body.classList.add('subtitle-small-text');
    } else if (settings.fontSize === 'large') {
        document.body.classList.add('subtitle-large-text');
    }
    
    // Yüksek kontrast
    if (settings.highContrast) {
        document.body.classList.add('subtitle-high-contrast');
    } else {
        document.body.classList.remove('subtitle-high-contrast');
    }
    
    // Pozisyon
    document.body.classList.remove('subtitle-position-top', 'subtitle-position-center');
    if (settings.position === 'top') {
        document.body.classList.add('subtitle-position-top');
    } else if (settings.position === 'center') {
        document.body.classList.add('subtitle-position-center');
    }
}

// DeepL API - Profesyonel Çeviri (Optimized)
async function translateText(text, sourceLang, targetLang) {
    try {
        console.log(`📝 DeepL çeviri isteği: "${text}" (${sourceLang} → ${targetLang})`);
        
        // DeepL dil kodlarını map et
        const deepLLangMap = {
            'en': 'EN',
            'tr': 'TR',
            'es': 'ES',
            'fr': 'FR',
            'de': 'DE',
            'it': 'IT',
            'pt': 'PT',
            'ja': 'JA',
            'zh-CN': 'ZH',
            'ko': 'KO',
            'nl': 'NL',
            'pl': 'PL',
            'ru': 'RU'
        };
        
        const sourceDeepL = deepLLangMap[sourceLang] || 'EN';
        const targetDeepL = deepLLangMap[targetLang] || 'TR';
        
        // Timeout ile fetch (max 3 saniye)
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        
        const response = await fetch('https://api-free.deepl.com/v2/translate', {
            method: 'POST',
            headers: {
                'Authorization': 'DeepL-Auth-Key e8eb6df4-fc08-48ea-b040-65ab80c1d8d0:fx',
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                'text': text,
                'source_lang': sourceDeepL,
                'target_lang': targetDeepL
            }),
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('DeepL API Hatası:', response.status, errorText);
            throw new Error(`DeepL API Error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.translations && data.translations.length > 0) {
            const translation = data.translations[0].text;
            console.log(`✅ DeepL çeviri başarılı: "${translation}"`);
            return translation;
        } else {
            throw new Error('DeepL: Çeviri bulunamadı');
        }
        
    } catch (error) {
        if (error.name === 'AbortError') {
            console.error('❌ DeepL timeout (3 saniye aşıldı)');
        } else {
            console.error('❌ DeepL çeviri hatası:', error);
        }
        // Hata durumunda orijinal metni döndür
        return text;
    }
}

// Speech Recognition başlat
function startRecognition() {
    if (!('webkitSpeechRecognition' in window)) {
        console.error('Ses tanıma desteklenmiyor');
        return;
    }

    const SpeechRecognition = window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    
    recognition.continuous = true;
    recognition.interimResults = true;
    
    const langMap = {
        'en': 'en-US',
        'tr': 'tr-TR',
        'es': 'es-ES',
        'fr': 'fr-FR',
        'de': 'de-DE',
        'ja': 'ja-JP',
        'zh-CN': 'zh-CN',
        'ko': 'ko-KR'
    };
    
    recognition.lang = langMap[settings.sourceLang] || 'en-US';

    let lastFinalTranscript = '';
    let translationCache = new Map();
    
    recognition.onresult = async (event) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                final += transcript + ' ';
            } else {
                interim += transcript;
            }
        }

        const text = (final + interim).trim();
        
        if (text) {
            // Orijinali HEMEN göster
            if (settings.showOriginal) {
                originalElement.textContent = text;
                originalElement.classList.add('show');
            }

            // Final sonuç geldiğinde
            if (final.trim() && final.trim() !== lastFinalTranscript) {
                lastFinalTranscript = final.trim();
                console.log('🔄 Çevriliyor:', final.trim());
                
                // Cache kontrolü
                if (translationCache.has(final.trim())) {
                    const cached = translationCache.get(final.trim());
                    console.log('⚡ Cache\'den alındı:', cached);
                    showSubtitle(final.trim(), cached);
                } else {
                    // Çevir
                    const translation = await translateText(final.trim(), settings.sourceLang, settings.targetLang);
                    console.log('✅ Çevrildi:', translation);
                    
                    if (translation && translation !== final.trim()) {
                        translationCache.set(final.trim(), translation);
                        showSubtitle(final.trim(), translation);
                    } else {
                        console.warn('⚠️ Çeviri başarısız, orijinal gösteriliyor');
                        showSubtitle(final.trim(), final.trim());
                    }
                }
            }
            // Interim için - her 5 kelimede bir çevir (HIZLI MOD)
            else if (interim.trim() && interim.split(' ').length >= 5) {
                const interimText = interim.trim();
                if (!translationCache.has(interimText)) {
                    // Arka planda çevir (bekleme yok)
                    translateText(interimText, settings.sourceLang, settings.targetLang).then(translation => {
                        if (translation) {
                            translationCache.set(interimText, translation);
                        }
                    });
                }
            }
        }
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
    };

    recognition.onend = () => {
        if (isActive) {
            setTimeout(() => recognition.start(), 100);
        }
    };

    recognition.start();
    isActive = true;
    console.log('🎤 Ses tanıma başladı');
}

// Speech Recognition durdur
function stopRecognition() {
    if (recognition) {
        recognition.stop();
        isActive = false;
        if (subtitleContainer) {
            subtitleContainer.classList.add('hidden');
        }
        console.log('🛑 Ses tanıma durduruldu');
    }
}

// Mesajları dinle (popup'tan gelen komutlar)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('📨 Mesaj alındı:', message);
    
    if (message.action === 'start') {
        if (!subtitleContainer) createSubtitleOverlay();
        applySettings(message.settings || {});
        startRecognition();
        sendResponse({ status: 'started' });
    } 
    else if (message.action === 'stop') {
        stopRecognition();
        sendResponse({ status: 'stopped' });
    }
    else if (message.action === 'updateSettings') {
        applySettings(message.settings);
        sendResponse({ status: 'settings_updated' });
    }
    else if (message.action === 'getStatus') {
        sendResponse({ isActive: isActive });
    }
    
    return true;
});

// Sayfa yüklendiğinde overlay'i hazırla
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createSubtitleOverlay);
} else {
    createSubtitleOverlay();
}

console.log('✅ Canlı Çeviri - Content Script yüklendi');
