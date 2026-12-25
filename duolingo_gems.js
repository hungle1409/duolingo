// ==UserScript==
// @name         Duolingo Gold Unlock (Shadowrocket)
// @namespace    https://github.com/x1nghao/loon-duolingo
// @version      14.0-SR
// @author       Minis (Adapted for Shadowrocket)
// @description  Inject Gold subscription, max energy/hearts/streak freeze for Duolingo.
// @match        *://*.duolingo.com/*
// @match        *://*.duolingo.cn/*
// @grant        none
// ==/UserScript==

/**
 * CẤU HÌNH THAM SỐ (Arguments)
 * Trong Shadowrocket, bạn có thể cấu hình tham số trong phần "Config" -> "Script" -> Chỉnh sửa script này.
 * Hoặc thêm vào dòng @match nếu script runner hỗ trợ, nhưng thường thì sửa trực tiếp biến bên dưới dễ hơn.
 * 
 * Định dạng tham số nếu dùng qua URL/Config: MAX_ENERGY=9999,TB=999,FZ=999
 */

// --- Bắt đầu lấy tham số ---
let ARGS = {};
try {
    // Thử lấy từ $argument (nếu Shadowrocket/QX hỗ trợ truyền vào)
    if (typeof $argument !== 'undefined' && $argument) {
        if (typeof $argument === 'string') {
            $argument.split(',').forEach(item => {
                const [key, value] = item.split('=');
                if (key && value) ARGS[key.trim()] = value.trim();
            });
        } else if (typeof $argument === 'object') {
            ARGS = $argument;
        }
    }
} catch (e) {
    console.log('Duolingo SR: Error parsing arguments', e);
}

// Hàm hỗ trợ lấy số
const numArg = (v, dft) => { 
    const n = parseInt(v, 10); 
    return Number.isFinite(n) && n > 0 ? n : dft; 
};

// --- Cấu hình mặc định (Có thể sửa trực tiếp tại đây nếu không dùng Argument) ---
const MAX_ENERGY = numArg(ARGS.MAX_ENERGY, 9999); // Năng lượng
const TB = numArg(ARGS.TB, 999);                 // Time Boost (Thời gian)
const FZ = numArg(ARGS.FZ, 999);                 // Streak Freeze (Bảo vệ chuỗi)

// Danh sách tính năng Gold/Max
const MAX_FEATURES = [
    'NO_NETWORK_ADS','UNLIMITED_HEARTS','LEGENDARY_LEVEL','MISTAKES_INBOX',
    'MASTERY_QUIZ','EXPLAIN_MY_ANSWER','LICENSED_SONGS','CAN_ADD_SECONDARY_MEMBERS',
    'DUOLINGO_MAX','ROLE_PLAY','VIDEO_CALL','ADVANCED_MATH',
    'NO_SUPER_PROMOS','CHAT_TUTORS','VIDEO_CALL_IN_PATH','VIDEO_CALL_IN_PRACTICE_HUB'
];
const PURCHASABLE_FEATURES = [
    'CAN_PURCHASE_IAP','CAN_PURCHASE_SUBSCRIPTION',
    'CAN_PURCHASE_APPLE_GIFT_SUBSCRIPTION','CAN_PURCHASE_LITE'
];

const PRODUCT_ID = 'com.duolingo.DuolingoMobile.subscription.Gold.TwelveMonth.25Q2WB7D.Trial7.240';
const EXPIRY_SECONDS = 10 * 365 * 24 * 3600; // 10 năm
const SUBSCRIPTION_ITEM_IDS = ['gold_subscription'];
const SUBSCRIPTION_FLAGS = [
    'has_item_gold_subscription','has_item_premium_subscription','has_item_immersive_subscription',
    'has_item_live_subscription','has_item_max_subscription'
];

function pushFeatures(arr) { 
    MAX_FEATURES.forEach(f => { if (!arr.includes(f)) arr.push(f); }); 
}

function mergeInto(target, items) {
    if (!Array.isArray(target)) return { list: items.slice(), changed: true };
    let changed = false;
    items.forEach(i => { if (!target.includes(i)) { target.push(i); changed = true; } });
    return { list: target, changed };
}

// ===== Gold Subscription Injection =====
function buildShopItem(now, userId) {
    return {
        purchaseId: '123xxx321yyy1234567890',
        purchaseDate: now,
        purchasePrice: 249,
        purchasedByUserId: userId,
        quantity: 1,
        expectedExpirationDate: now + EXPIRY_SECONDS,
        id: 'gold_subscription',
        itemName: 'gold_subscription',
        xpBoostMultiplier: 1.0,
        familyPlanInfo: {
            ownerId: userId,
            secondaryMembers: [],
            inviteToken: '',
            pendingInvites: [],
            pendingInviteSuggestions: []
        },
        subscriptionInfo: {
            currency: 'USD',
            expectedExpiration: now + EXPIRY_SECONDS,
            firstPaymentDate: now,
            isFreeTrialPeriod: true,
            isIntroOfferPeriod: false,
            isInBillingRetryPeriod: false,
            periodLength: 12,
            price: 99999,
            productId: PRODUCT_ID,
            promotionalOfferId: '',
            renewer: 'APPLE',
            renewing: true,
            renewingIsFamilyPlan: true,
            renewingProductId: null,
            renewingType: 'gold',
            tier: 'twelve_month',
            type: 'gold',
            vendorPurchaseId: '123456789012345'
        }
    };
}

function buildSubscriptionConfig(now) {
    return {
        vendorPurchaseId: '123456789012345',
        isInBillingRetryPeriod: false,
        isInGracePeriod: false,
        pauseStart: now,
        pauseEnd: null,
        productId: PRODUCT_ID,
        receiptSource: 1,
        expirationTimestamp: (now + EXPIRY_SECONDS) * 1000,
        isFreeTrialPeriod: true,
        itemType: 'gold_subscription'
    };
}

function isFullUser(d) {
    const hasStructure = Array.isArray(d.shopItems) || (!!d.trackingProperties && typeof d.trackingProperties === 'object');
    if (!hasStructure) return false;
    return d.subscriberLevel !== undefined || d.id !== undefined;
}

function injectSubscription(d) {
    const now = Math.floor(Date.now() / 1000);
    let changed = false;
    if (!Array.isArray(d.shopItems)) d.shopItems = [];
    if (!d.shopItems.some(i => i && SUBSCRIPTION_ITEM_IDS.includes(i.id))) {
        d.shopItems.push(buildShopItem(now, d.id || 0));
        changed = true;
    }
    if (!Array.isArray(d.subscriptionConfigs)) d.subscriptionConfigs = [];
    if (!d.subscriptionConfigs.some(c => c && c.itemType === 'gold_subscription')) {
        d.subscriptionConfigs.push(buildSubscriptionConfig(now));
        changed = true;
    }
    if (!d.trackingProperties || typeof d.trackingProperties !== 'object') d.trackingProperties = {};
    SUBSCRIPTION_FLAGS.forEach(k => {
        if (d.trackingProperties[k] !== true) { d.trackingProperties[k] = true; changed = true; }
    });
    if (d.trackingProperties.monetizable_status !== 'free_trial_owner_max') {
        d.trackingProperties.monetizable_status = 'free_trial_owner_max';
        changed = true;
    }
    return changed;
}

// ===== User Model Modification =====
function modUser(d) {
    let m = false;
    if (d.subscriberLevel && d.subscriberLevel !== 'GOLD') { d.subscriberLevel = 'GOLD'; m = true; }
    if (typeof d.hasPlus === 'boolean' && !d.hasPlus) { d.hasPlus = true; m = true; }
    if (typeof d.superAggregatedState === 'string' && d.superAggregatedState !== 'IS_SUPER') { d.superAggregatedState = 'IS_SUPER'; m = true; }
    
    if (d.health) { d.health.unlimitedHeartsAvailable = true; m = true; }
    
    if (d.energyConfig) { 
        d.energyConfig.maxEnergy = MAX_ENERGY; 
        d.energyConfig.energy = MAX_ENERGY; 
        m = true; 
    }
    
    if (d.timerBoostConfig) {
        d.timerBoostConfig.timerBoosts = TB;
        d.timerBoostConfig.hasFreeTimerBoost = true;
        d.timerBoostConfig.hasPurchasedTimerBoost = true;
        d.timerBoostConfig.timePerBoost = 7200; 
        m = true;
    }
    
    if (d.trackingProperties) {
        d.trackingProperties.num_item_streak_freeze = FZ;
        d.trackingProperties.num_item_streak_freeze_total = FZ;
        d.trackingProperties.has_item_streak_freeze = true;
        d.trackingProperties.has_item_weekend_amulet = true;
        d.trackingProperties.has_item_streak_wager = true; 
        m = true;
    }
    
    if (d.xpBoostMultiplier !== undefined && d.xpBoostMultiplier !== 5) { d.xpBoostMultiplier = 5; m = true; }
    
    if (Array.isArray(d.subscriptionFeatures)) { pushFeatures(d.subscriptionFeatures); m = true; }
    return m;
}

// ===== Config Modification =====
function modConfig(d) {
    if (!d.featureFlags || typeof d.featureFlags !== 'object') return false;
    const ff = d.featureFlags;
    ff.ios_video_call_tab_should_force_unavailable_state = false;
    ff.ios_video_call_public_testing_indicator_china = true;
    ff.ios_role_play_on_path = true;
    ff.ios_duolingo_max_video_probability = 1.0;
    ff.ios_fetch_subscription_features = true;
    
    if (!Array.isArray(d.subscriptionFeatures)) d.subscriptionFeatures = [];
    pushFeatures(d.subscriptionFeatures);
    d.xpBoostMultiplier = 5;
    return true;
}

// ===== Feature Lists Modification =====
function modFeatureLists(d) {
    let changed = false;
    const sub = mergeInto(d.subscriptionFeatures, MAX_FEATURES);
    if (sub.changed) { d.subscriptionFeatures = sub.list; changed = true; }
    
    const adv = mergeInto(d.advertisableFeatures, MAX_FEATURES);
    if (adv.changed) { d.advertisableFeatures = adv.list; changed = true; }
    
    const pur = mergeInto(d.purchasableFeatures, PURCHASABLE_FEATURES);
    if (pur.changed) { d.purchasableFeatures = pur.list; changed = true; }
    return changed;
}

// ===== Main Handler =====
function handleParsed(d, url) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    
    // Bỏ qua experiments
    if (Array.isArray(d.experiments) && d.experiments.length && d.experiments[0] && typeof d.experiments[0].name === 'string') return null;
    
    let m = false;
    
    // Inject Subscription
    if (isFullUser(d) && injectSubscription(d)) m = true;
    
    // Streak Shields
    if (d.streakShields || (url && url.includes('streak-shield'))) {
        d.streakShields = d.streakShields || [];
        if (d.streakShields.length === 0) {
            d.streakShields.push({startDate:{year:2026, month:1, day:1}, endDate:{year:2099, month:12, day:31}});
        } else {
            d.streakShields.forEach(s => { 
                s.endDate = {year:2099, month:12, day:31}; 
                s.startDate = {year:2026, month:1, day:1}; 
            });
        }
        m = true;
    }
    
    // Achievements
    if (d.achievements && Array.isArray(d.achievements)) {
        d.achievements.forEach(a => {
            a.tier = 9; a.count = 99999; a.shouldShowUnlock = false; a.noProgressBar = true;
            let ts = []; let now = Date.now();
            for (let t = 0; t < (a.tierCounts ? a.tierCounts.length : 10); t++) ts.push(now - (10-t) * 86400000);
            a.unlockTimestamps = ts;
        });
        m = true;
    }
    
    // Config
    if (d.featureFlags && typeof d.featureFlags === 'object' && modConfig(d)) m = true;
    
    // Feature Lists
    const isFeatureEndpoint = !!url && (/available-features|\/advertisable-features/i.test(url));
    if ((isFeatureEndpoint || Array.isArray(d.advertisableFeatures) || Array.isArray(d.purchasableFeatures)) && modFeatureLists(d)) m = true;
    
    // User Model
    if (modUser(d)) m = true;
    
    return m ? d : null;
}

function modBatch(b) {
    try {
        let o = JSON.parse(b);
        if (!Array.isArray(o.responses)) return b;
        let changed = false;
        for (let r of o.responses) {
            if (!r || typeof r !== 'object') continue;
            if (r.status === 304) continue;
            if (r.status === 400 && r.body === '') { r.status = 200; r.body = '{}'; changed = true; continue; }
            if (r.status !== 200) continue;
            
            const body = r.body;
            if (body === null || body === undefined || body === '') continue;
            
            const wasString = typeof body === 'string';
            let d;
            if (wasString) {
                try { d = JSON.parse(body); } catch(e) { continue; }
            } else if (typeof body === 'object') {
                d = body;
            } else {
                continue;
            }
            
            const out = handleParsed(d, r.url || '');
            if (out) { 
                r.body = wasString ? JSON.stringify(out) : out; 
                changed = true; 
            }
        }
        return changed ? JSON.stringify(o) : b;
    } catch(e) { 
        console.log('duolingo-gems batch error: ' + e); 
        return b; 
    }
}

function standalone(url, b) {
    try {
        let d = JSON.parse(b);
        const out = handleParsed(d, url);
        return out ? JSON.stringify(out) : b;
    } catch(e) { 
        console.log('duolingo-gems standalone error: ' + e); 
        return b; 
    }
}

// ===== Entry Point for Shadowrocket =====
// Shadowrocket uses $response.body and $done({body: ...})
try {
    const url = $request.url;
    const body = $response.body;
    
    if (!body) { 
        $done({}); 
        return; 
    }
    
    // Xử lý Batch API
    if (url.includes('/batch')) { 
        $done({ body: modBatch(body) }); 
        return; 
    }
    
    // Chỉ xử lý các request GET (đọc dữ liệu), bỏ qua POST/PUT (tránh lỗi submit bài)
    if ($request.method.toUpperCase() !== 'GET') { 
        $done({}); 
        return; 
    }
    
    $done({ body: standalone(url, body) });
    
} catch(e) { 
    console.log('Duolingo SR Global Error: ' + e); 
    $done({}); 
}