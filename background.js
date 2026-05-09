// Background service worker

// Extension yüklendiğinde
chrome.runtime.onInstalled.addListener(() => {
    console.log('✅ Canlı Çeviri Extension yüklendi!');
    
    // Varsayılan ayarları kaydet
    chrome.storage.local.set({
        settings: {
            showOriginal: true,
            fontSize: 'normal',
            highContrast: false,
            sourceLang: 'en',  // Kaynak: English
            targetLang: 'tr'   // Hedef: Türkçe
        },
        isActive: false
    });
});

// Tab değiştiğinde durumu kontrol et
chrome.tabs.onActivated.addListener(async (activeInfo) => {
    const result = await chrome.storage.local.get(['isActive']);
    if (result.isActive) {
        // Yeni tab'a da aktif durumu gönder
        setTimeout(() => {
            chrome.tabs.sendMessage(activeInfo.tabId, { action: 'getStatus' }).catch(() => {
                // Hata olursa sessizce geç (content script henüz yüklenmemiş olabilir)
            });
        }, 100);
    }
});

console.log('✅ Background service worker hazır');
