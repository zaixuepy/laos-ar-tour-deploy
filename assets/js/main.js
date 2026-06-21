// ===== Main Application Logic =====

// --- Loading ---
window.addEventListener('load', () => {
  setTimeout(() => {
    const loader = document.getElementById('loading');
    loader.classList.add('hide');
    setTimeout(() => loader.style.display = 'none', 500);
  }, 800);
});

// --- Navbar Scroll Effect ---
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  const scrollTop = document.getElementById('scrollTop');
  
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
  
  if (window.scrollY > 500) {
    scrollTop.classList.add('show');
  } else {
    scrollTop.classList.remove('show');
  }
});

// --- Mobile Menu ---
function toggleMobileMenu() {
  document.getElementById('navLinks').classList.toggle('show');
}

// --- Page Switching ---
function switchPage(page, section) {
  // Hide all pages
  document.querySelectorAll('.page-section').forEach(p => p.classList.remove('active'));
  
  // Show target page
  const targetPage = document.getElementById('page-' + page);
  if (targetPage) {
    targetPage.classList.add('active');
  }
  
  // Update nav active state
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
  const navMap = { 'home': 0, 'ar-service': 1, 'aigc': 2 };
  const idx = navMap[page];
  if (idx !== undefined) {
    const links = document.querySelectorAll('.nav-links a');
    if (links[idx]) links[idx].classList.add('active');
  }
  
  // Close mobile menu
  document.getElementById('navLinks').classList.remove('show');
  
  // Scroll to top or section
  window.scrollTo({ top: 0, behavior: 'smooth' });
  
  if (section) {
    setTimeout(() => {
      scrollToSection(section);
    }, 300);
  }
  
  // Trigger animations
  setTimeout(observeAnimations, 100);
}

function scrollToSection(id) {
  const el = document.getElementById(id);
  if (el) {
    const offset = 80;
    const top = el.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top, behavior: 'smooth' });
  }
}

// --- Scroll Animations ---
function observeAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1 });
  
  document.querySelectorAll('.fade-in, .fade-in-left, .fade-in-right').forEach(el => {
    observer.observe(el);
  });
}

function updateAdventureBadges() {
  // Adventure star ratings removed as per user request.
  document.querySelectorAll('.dest-adv-badge, .nearby-card .adv-badge, .itin-adv-badge').forEach(badge => {
    if (badge) badge.style.display = 'none';
  });
}

// --- Favorites (localStorage) ---
const FAVORITES_KEY = 'laos_ar_favorites_v1';

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveFavorites(list) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
  } catch (_) {
    // ignore
  }
}

function isFavorited(id) {
  return loadFavorites().some(x => x && x.id === id);
}

function setFavoriteButtonsState(id, active) {
  const esc = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function')
    ? CSS.escape(id)
    : String(id).replace(/"/g, '\\"');
  const selector = `[data-fav-id="${esc}"]`;
  document.querySelectorAll(selector).forEach(btn => {
    btn.classList.toggle('is-active', !!active);
  });
}

function toggleFavoriteById(id) {
  const favs = loadFavorites();
  const next = favs.filter(x => x && x.id !== id);
  saveFavorites(next);
  setFavoriteButtonsState(id, false);
  renderFavoritesSummary();
}

function toggleFavoriteFromEl(btn, evt) {
  if (evt && typeof evt.stopPropagation === 'function') evt.stopPropagation();
  const id = btn?.dataset?.favId;
  if (!id) return;

  const favs = loadFavorites();
  const exists = favs.find(x => x && x.id === id);
  if (exists) {
    const next = favs.filter(x => x && x.id !== id);
    saveFavorites(next);
    setFavoriteButtonsState(id, false);
  } else {
    const item = {
      id,
      name: {
        zh: btn.dataset.favNameZh || '',
        en: btn.dataset.favNameEn || ''
      }
    };
    favs.unshift(item);
    saveFavorites(favs.slice(0, 50));
    setFavoriteButtonsState(id, true);
  }
  renderFavoritesSummary();
}

function syncFavoriteButtons() {
  const favs = loadFavorites();
  const set = new Set(favs.map(x => x?.id).filter(Boolean));
  document.querySelectorAll('[data-fav-id]').forEach(btn => {
    const id = btn.dataset.favId;
    btn.classList.toggle('is-active', set.has(id));
  });
}

function renderFavoritesSummary() {
  const el = document.getElementById('favoritesSummary');
  if (!el) return;

  const lang = typeof currentLang !== 'undefined' ? currentLang : 'zh';
  const t = typeof translations !== 'undefined' ? translations[lang] : null;
  const favs = loadFavorites();

  if (!favs.length) {
    el.innerHTML = t?.fav_empty || (lang === 'zh'
      ? '你还没有收藏景点。看到喜欢的景点，点一下 ♥ 收藏。'
      : 'No saved attractions yet. Tap ♥ to save places you like.');
    return;
  }

  const title = t?.fav_saved || (lang === 'zh' ? '你已收藏：' : 'Saved:');
  const pills = favs.slice(0, 12).map(x => {
    const name = x?.name?.[lang] || x?.name?.zh || x?.name?.en || x?.id;
    const safeId = String(x.id).replace(/"/g, '&quot;');
    return `<button class="fav-pill" type="button" onclick="toggleFavoriteById(&quot;${safeId}&quot;)">♥ ${name}</button>`;
  }).join('');

  const more = favs.length > 12
    ? `<span class="fav-pill" style="cursor:default;">+${favs.length - 12}</span>`
    : '';

  el.innerHTML = `${title}<div class="fav-list">${pills}${more}</div>`;
}

document.addEventListener('DOMContentLoaded', () => {
  // --- AIGC 事件绑定 ---
  const imageBtn = document.getElementById('aigc-generate-image-btn');
  const videoBtn = document.getElementById('aigc-generate-video-btn');
  if (imageBtn) imageBtn.addEventListener('click', () => generateAIGC('image'));
  if (videoBtn) videoBtn.addEventListener('click', () => generateAIGC('video'));

  // 上传按钮触发文件选择
  const uploadBtn = document.getElementById('aigc-upload-btn');
  const fileInput = document.getElementById('aigc-file-input');
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => fileInput.click());
  }

  // 文件选择后：预览图片 + 启用生成按钮
  if (fileInput) {
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;

      // 显示预览
      const previewImg = document.getElementById('aigc-preview-image');
      const placeholder = document.querySelector('.aigc-preview-placeholder');
      if (previewImg) {
        const reader = new FileReader();
        reader.onload = (e) => {
          previewImg.src = e.target.result;
          previewImg.style.display = 'block';
          if (placeholder) placeholder.style.display = 'none';
        };
        reader.readAsDataURL(file);
      }

      // 启用生成按钮
      if (imageBtn) imageBtn.disabled = false;
      if (videoBtn) videoBtn.disabled = false;

      // 清空上次结果
      const imgContainer = document.getElementById('aigc-image-container');
      const vidContainer = document.getElementById('aigc-video-container');
      const resultPlaceholder = document.getElementById('aigc-result-placeholder');
      if (imgContainer) imgContainer.innerHTML = '';
      if (vidContainer) { vidContainer.innerHTML = ''; vidContainer.style.display = 'none'; }
      if (resultPlaceholder) resultPlaceholder.style.display = 'flex';
    });
  }

  // 相机按钮打开相机弹窗
  const cameraBtn = document.getElementById('aigc-camera-btn');
  if (cameraBtn) {
    cameraBtn.addEventListener('click', openCameraModal);
  }

  // 拍照按钮
  const captureBtn = document.getElementById('camera-capture-btn');
  if (captureBtn) {
    captureBtn.addEventListener('click', () => {
      const video = document.getElementById('camera-video');
      const canvas = document.getElementById('camera-canvas');
      if (!video || !canvas) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);

      canvas.toBlob(blob => {
        if (!blob) return;
        const file = new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' });
        const dt = new DataTransfer();
        dt.items.add(file);
        const fi = document.getElementById('aigc-file-input');
        if (fi) {
          fi.files = dt.files;
          fi.dispatchEvent(new Event('change'));
        }
        closeCameraModal();
      }, 'image/jpeg', 0.92);
    });
  }

  // 点击背景关闭相机弹窗
  const cameraModal = document.getElementById('cameraModal');
  if (cameraModal) {
    cameraModal.addEventListener('click', function(e) {
      if (e.target === this) closeCameraModal();
    });
  }

  observeAnimations();
  renderGuides();
  renderAdventureGrid();
  updateAdventureBadges();
  syncFavoriteButtons();
  renderFavoritesSummary();
});

// --- POI Data (含冒险指数) ---
const poiData = [
  { name: { zh: '琅勃拉邦', en: 'Luang Prabang' }, desc: { zh: '世界文化遗产古城，烹饪与湄公河交汇的宁静之地。AR体验：重现古代皇宫盛景。', en: 'UNESCO World Heritage ancient city. AR Experience: Recreate ancient royal palace scenes.' }, img: './assets/images/luangprabang.jpg', ar: { zh: 'AR互动: 古代皇宫3D重建', en: 'AR: Ancient Palace 3D Reconstruction' }, adventure: 2 },
  { name: { zh: '万象', en: 'Vientiane' }, desc: { zh: '老挝首都，凯旋门与多元城市风貌交织。AR体验：凯旋门历史变迁动画。', en: 'Capital of Laos with Patuxai and a vibrant cityscape. AR: Patuxai historical animation.' }, img: './assets/images/vientiane-patuxai.jpg', ar: { zh: 'AR互动: 凯旋门历史变迁', en: 'AR: Patuxai Historical Timeline' }, adventure: 2 },
  { name: { zh: '万荣', en: 'Vang Vieng' }, desc: { zh: '喀斯特地貌与南松河的完美邂逅。AR体验：热气球虚拟飞行体验。', en: 'Karst landscapes meet Nam Song River. AR: Virtual hot air balloon flight.' }, img: './assets/images/vangvieng-hero.jpg', ar: { zh: 'AR互动: 热气球虚拟飞行', en: 'AR: Virtual Balloon Flight' }, adventure: 4 },
  { name: { zh: '巴松高原', en: 'Bolaven Plateau' }, desc: { zh: '以咖啡园与火山土壤闻名，打卡CC1971炮弹主题咖啡店，开启“咖啡+自然”的慢旅行。AR体验：咖啡溯源互动地图。', en: 'Famous for coffee plantations and volcanic soil. Visit the CC1971 shell-themed cafe for a coffee & nature slow trip. AR: Interactive coffee origin map.' }, img: './assets/images/mekong-sunset.jpg', ar: { zh: 'AR互动: 咖啡溯源互动地图', en: 'AR: Interactive Coffee Origin Map' }, adventure: 3 },
  { name: { zh: '万象美食街', en: 'Vientiane Food Street' }, desc: { zh: '品尝地道老挝美食，从Laap到糯米饭。AR体验：美食制作过程3D展示。', en: 'Taste authentic Lao cuisine. AR: 3D food preparation demonstration.' }, img: './assets/images/street-food.jpg', ar: { zh: 'AR互动: 美食3D制作展示', en: 'AR: 3D Food Making Demo' }, adventure: 2 },
  { name: { zh: '光西瀑布', en: 'Kuang Si Falls' }, desc: { zh: '琅勃拉邦最美的瀑布群，碧绿的水池如翡翠般。AR体验：瀑布生态系统解说。', en: 'Most beautiful waterfall near Luang Prabang. AR: Waterfall ecosystem guide.' }, img: './assets/images/kuangsi-falls2.jpg', ar: { zh: 'AR互动: 瀑布生态导览', en: 'AR: Waterfall Ecosystem Guide' }, adventure: 3 }
];

function showPOI(index) {
  const poi = poiData[index];
  const card = document.getElementById('poiCard');
  const lang = currentLang;
  const t = typeof translations !== 'undefined' ? translations[lang] : null;
  
  document.getElementById('poiImg').src = poi.img;
  document.getElementById('poiName').textContent = poi.name[lang];
  document.getElementById('poiDesc').textContent = poi.desc[lang];
  document.getElementById('poiAR').textContent = poi.ar[lang];
  const advEl = document.getElementById('poiAdventure');
  if (advEl) advEl.style.display = 'none';

  const favBtn = document.getElementById('poiFavBtn');
  if (favBtn) {
    favBtn.dataset.favId = `poi_${index}`;
    favBtn.dataset.favNameZh = poi.name.zh;
    favBtn.dataset.favNameEn = poi.name.en;
    favBtn.classList.toggle('is-active', isFavorited(`poi_${index}`));
  }
  
  // Position the card near the clicked POI
  const pois = document.querySelectorAll('.map-poi');
  const clickedPoi = pois[index];
  const mapContainer = document.getElementById('arMap');
  
  const poiRect = clickedPoi.getBoundingClientRect();
  const mapRect = mapContainer.getBoundingClientRect();
  
  let left = poiRect.left - mapRect.left + 50;
  let top = poiRect.top - mapRect.top - 50;
  
  // Keep card within map bounds
  if (left + 280 > mapRect.width) left = mapRect.width - 300;
  if (left < 10) left = 10;
  if (top + 300 > mapRect.height) top = mapRect.height - 320;
  if (top < 10) top = 10;
  
  card.style.left = left + 'px';
  card.style.top = top + 'px';
  card.classList.add('show');
}

function closePOI() {
  document.getElementById('poiCard').classList.remove('show');
}

// --- AR Filter ---
function filterPOI(type) {
  document.querySelectorAll('.ar-filter').forEach(f => f.classList.remove('active'));
  event.target.classList.add('active');
  
  document.querySelectorAll('.map-poi').forEach(poi => {
    if (type === 'all' || poi.dataset.type === type) {
      poi.style.display = 'block';
    } else {
      poi.style.display = 'none';
    }
  });
}

// --- AR Camera ---
function launchAR() {
  const cameraView = document.getElementById('arCameraView');
  const video = document.getElementById('arVideo');
  
  cameraView.classList.add('active');
  
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ 
      video: { facingMode: 'environment' } 
    })
    .then(stream => {
      video.srcObject = stream;
    })
    .catch(err => {
      console.log('Camera not available:', err);
      // Show placeholder
      video.style.display = 'none';
      cameraView.style.background = 'linear-gradient(135deg, #1a1a2e, #16213e)';
    });
  }
}

function closeAR() {
  const cameraView = document.getElementById('arCameraView');
  const video = document.getElementById('arVideo');
  
  cameraView.classList.remove('active');
  
  if (video.srcObject) {
    video.srcObject.getTracks().forEach(track => track.stop());
    video.srcObject = null;
  }
}

// --- AIGC Generation ---
const BACKEND_URL = 'http://localhost:3000';

async function generateAIGC(type) {
  const fileInput = document.getElementById('aigc-file-input');
  const imageContainer = document.getElementById('aigc-image-container');
  const videoContainer = document.getElementById('aigc-video-container');
  const resultPlaceholder = document.getElementById('aigc-result-placeholder');
  const progressContainer = document.getElementById('aigc-progress-container');
  const progressBar = document.getElementById('aigc-progress-bar');
  const progressText = document.getElementById('aigc-progress-text');

  if (!fileInput.files || fileInput.files.length === 0) {
    alert('请先选择一个文件');
    return;
  }

  const file = fileInput.files[0];
  const formData = new FormData();
  formData.append('image', file);

  const endpoint = type === 'image' ? '/generate-image' : '/generate-video';
  const button = document.getElementById(`aigc-generate-${type}-btn`);
  const otherBtn = document.getElementById(`aigc-generate-${type === 'image' ? 'video' : 'image'}-btn`);

  // 隐藏占位符，显示加载状态
  if (resultPlaceholder) resultPlaceholder.style.display = 'none';
  imageContainer.innerHTML = '';
  videoContainer.innerHTML = '';
  videoContainer.style.display = 'none';

  // 显示进度条
  if (progressContainer) {
    progressContainer.style.display = 'block';
    progressBar.style.width = '0%';
    progressText.textContent = type === 'image' ? '正在生成图片...' : '正在生成视频...';
  }

  // 模拟进度动画
  let progress = 0;
  const progressInterval = setInterval(() => {
    progress = Math.min(progress + Math.random() * 15, 85);
    if (progressBar) progressBar.style.width = progress + '%';
  }, 400);

  button.disabled = true;
  if (otherBtn) otherBtn.disabled = true;

  // 在结果框显示 loader
  const resultBox = imageContainer.closest('.aigc-result-box') || imageContainer.parentElement;
  imageContainer.innerHTML = '<div class="loader"></div>';

  try {
    const response = await fetch(`${BACKEND_URL}${endpoint}`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    clearInterval(progressInterval);
    if (progressBar) progressBar.style.width = '100%';
    if (progressText) progressText.textContent = '生成完成！';

    setTimeout(() => {
      if (progressContainer) progressContainer.style.display = 'none';
    }, 800);

    imageContainer.innerHTML = '';

    if (type === 'image') {
      imageContainer.innerHTML = `
        <div style="position:relative;width:100%;height:100%;">
          <img src="${result.imageUrl}" alt="生成的图片" style="width:100%;height:100%;object-fit:cover;border-radius:var(--radius);">
          <a href="${result.imageUrl}" download="laos-aigc.jpg" class="aigc-download-btn" title="下载图片">
            <i data-lucide="download" style="width:16px;height:16px;"></i> 下载
          </a>
        </div>`;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    } else if (result.pending) {
      // 视频生成中，显示等待提示和查询按钮
      videoContainer.style.display = 'flex';
      videoContainer.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:20px;text-align:center;">
          <div style="font-size:2rem;">🎬</div>
          <p style="color:var(--text-secondary);font-size:0.9rem;line-height:1.6;">${result.message}</p>
          <button class="aigc-btn primary" onclick="queryVideo('${result.requestId}')">
            <i data-lucide="refresh-cw" style="width:16px;height:16px;"></i> 查询视频进度
          </button>
        </div>`;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    } else {
      videoContainer.style.display = 'flex';
      videoContainer.innerHTML = `
        <div style="position:relative;width:100%;height:100%;">
          <video src="${result.videoUrl}" controls autoplay style="width:100%;height:100%;border-radius:var(--radius);"></video>
          <a href="${result.videoUrl}" download="laos-aigc.mp4" class="aigc-download-btn" title="下载视频">
            <i data-lucide="download" style="width:16px;height:16px;"></i> 下载
          </a>
        </div>`;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

  } catch (error) {
    clearInterval(progressInterval);
    if (progressContainer) progressContainer.style.display = 'none';
    console.error('AIGC生成失败:', error);
    imageContainer.innerHTML = `<span style="color:var(--coral);font-size:0.85rem;padding:12px;text-align:center;">生成失败，请确认后台服务已启动（npm start）</span>`;
  } finally {
    button.disabled = false;
    if (otherBtn) otherBtn.disabled = false;
  }
}

// --- 相机弹窗 ---
function openCameraModal() {
  const modal = document.getElementById('cameraModal');
  const video = document.getElementById('camera-video');
  if (!modal) return;

  modal.classList.add('show');

  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      .then(stream => {
        video.srcObject = stream;
      })
      .catch(() => {
        // 相机不可用时静默处理
      });
  }
}

function closeCameraModal() {
  const modal = document.getElementById('cameraModal');
  const video = document.getElementById('camera-video');
  if (!modal) return;

  modal.classList.remove('show');
  if (video && video.srcObject) {
    video.srcObject.getTracks().forEach(t => t.stop());
    video.srcObject = null;
  }
}



// --- 查询视频进度 ---
async function queryVideo(requestId) {
  const videoContainer = document.getElementById('aigc-video-container');

  videoContainer.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:20px;text-align:center;">
      <div class="loader"></div>
      <p style="color:var(--text-muted);font-size:0.9rem;">正在查询视频状态...</p>
    </div>`;

  try {
    const response = await fetch(`${BACKEND_URL}/query-video`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId })
    });
    const result = await response.json();

    if (result.status === 'Succeed' && result.videoUrl) {
      videoContainer.innerHTML = `
        <div style="position:relative;width:100%;height:100%;">
          <video src="${result.videoUrl}" controls autoplay style="width:100%;height:100%;border-radius:var(--radius);"></video>
          <a href="${result.videoUrl}" download="laos-aigc.mp4" class="aigc-download-btn" title="下载视频">
            <i data-lucide="download" style="width:16px;height:16px;"></i> 下载
          </a>
        </div>`;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    } else if (result.status === 'Failed') {
      videoContainer.innerHTML = `<span style="color:var(--coral);font-size:0.85rem;padding:12px;">视频生成失败，请重新尝试。</span>`;
    } else {
      // 仍在生成中
      videoContainer.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:20px;text-align:center;">
          <div style="font-size:2rem;">⏳</div>
          <p style="color:var(--text-secondary);font-size:0.9rem;line-height:1.6;">视频仍在生成中，请稍后再试</p>
          <button class="aigc-btn primary" onclick="queryVideo('${requestId}')">
            <i data-lucide="refresh-cw" style="width:16px;height:16px;"></i> 再次查询
          </button>
        </div>`;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  } catch (error) {
    videoContainer.innerHTML = `<span style="color:var(--coral);font-size:0.85rem;padding:12px;">查询失败，请稍后重试。</span>`;
  }
}
function playVideo(type) {
  const modal = document.getElementById('videoModal');
  const video = document.getElementById('modalVideo');
  
  const videoMap = {
    lagoon: './assets/videos/lagoon.mp4',
    cave: './assets/videos/cave.mp4',
    balloon: './assets/videos/balloon.mp4'
  };
  
  video.src = videoMap[type];
  modal.classList.add('show');
  video.play();
}

function closeVideo() {
  const modal = document.getElementById('videoModal');
  const video = document.getElementById('modalVideo');
  
  video.pause();
  video.src = '';
  modal.classList.remove('show');
}

// Close video on backdrop click
document.getElementById('videoModal').addEventListener('click', function(e) {
  if (e.target === this) closeVideo();
});

// --- Route Generator ---
const routes = [
  {
    title: { zh: '四日万荣生态探险之旅', en: '4-Day Vang Vieng Eco Adventure' },
    days: [
      { day: { zh: '第1天', en: 'Day 1' }, content: { zh: '抵达万荣 → 南松河竹筏漂流 → 入住河畔生态酒店', en: 'Arrive Vang Vieng → Nam Song River bamboo rafting → Check in riverside eco hotel' }},
      { day: { zh: '第2天', en: 'Day 2' }, content: { zh: '蓝色泻湖1号&2号 → 溶洞探险 → 当地美食体验', en: 'Blue Lagoon 1 & 2 → Cave exploration → Local food experience' }},
      { day: { zh: '第3天', en: 'Day 3' }, content: { zh: '热气球日出飞行 → 喀斯特徒步 → 夕阳观景台', en: 'Hot air balloon sunrise flight → Karst trekking → Sunset viewpoint' }},
      { day: { zh: '第4天', en: 'Day 4' }, content: { zh: '清晨瑜伽 → 传统手工艺村 → 返程', en: 'Morning yoga → Traditional handicraft village → Return' }}
    ]
  },
  {
    title: { zh: '五日文化遗产巡礼', en: '5-Day Cultural Heritage Tour' },
    days: [
      { day: { zh: '第1天', en: 'Day 1' }, content: { zh: '万象凯旋门AR导览 → 国家博物馆 → 湄公河畔晚餐', en: 'Vientiane Patuxai AR tour → National Museum → Mekong riverside dinner' }},
      { day: { zh: '第2天', en: 'Day 2' }, content: { zh: '万象→琅勃拉邦（中老铁路）→ 古城漫步', en: 'Vientiane → Luang Prabang (China-Laos Railway) → Old town walk' }},
      { day: { zh: '第3天', en: 'Day 3' }, content: { zh: '清晨老城漫步 → 皇宫博物馆 → 光西瀑布', en: 'Morning old-town walk → Royal Palace Museum → Kuang Si Falls' }},
      { day: { zh: '第4天', en: 'Day 4' }, content: { zh: '湄公河游船 → 织布村 → 夜市探索', en: 'Mekong cruise → Weaving village → Night market exploration' }},
      { day: { zh: '第5天', en: 'Day 5' }, content: { zh: '清晨市场 → 传统烹饪课 → 返程', en: 'Morning market → Traditional cooking class → Return' }}
    ]
  },
  {
    title: { zh: '三日万荣极限运动之旅', en: '3-Day Vang Vieng Extreme Sports Trip' },
    days: [
      { day: { zh: '第1天', en: 'Day 1' }, content: { zh: '抵达万荣 → 攀岩体验 → 蓝色泻湖跳水', en: 'Arrive Vang Vieng → Rock climbing → Blue Lagoon cliff jumping' }},
      { day: { zh: '第2天', en: 'Day 2' }, content: { zh: '热气球飞行 → 皮划艇 → 溶洞探险', en: 'Hot air balloon → Kayaking → Cave exploration' }},
      { day: { zh: '第3天', en: 'Day 3' }, content: { zh: '丛林飞跃 → 山地自行车 → 返程', en: 'Zip-lining → Mountain biking → Return' }}
    ]
  },
  {
    title: { zh: '六日老挝咖啡与美食之旅', en: '6-Day Laos Coffee & Food Tour' },
    days: [
      { day: { zh: '第1天', en: 'Day 1' }, content: { zh: '万象到达 → 当地市场美食探索 → 老挝啤酒工厂', en: 'Arrive Vientiane → Local market food tour → Beerlao brewery' }},
      { day: { zh: '第2天', en: 'Day 2' }, content: { zh: '传统烹饪课 → Laap制作体验 → 夜市小吃', en: 'Traditional cooking class → Laap making → Night market snacks' }},
      { day: { zh: '第3天', en: 'Day 3' }, content: { zh: '前往波罗芬高原 → 咖啡种植园参观', en: 'Travel to Bolaven Plateau → Coffee plantation visit' }},
      { day: { zh: '第4天', en: 'Day 4' }, content: { zh: '咖啡采摘体验 → 烘焙工坊 → 品鉴课程', en: 'Coffee picking → Roasting workshop → Tasting course' }},
      { day: { zh: '第5天', en: 'Day 5' }, content: { zh: '瀑布群徒步 → 少数民族村落 → 手工艺品', en: 'Waterfall trekking → Ethnic minority village → Handicrafts' }},
      { day: { zh: '第6天', en: 'Day 6' }, content: { zh: '孔帕平瀑布 → 四千美岛骑行休闲 → 告别晚宴', en: 'Khone Phapheng Falls → 4000 Islands cycling & leisure → Farewell dinner' }}
    ]
  },
  {
    title: { zh: '四日中老铁路沿线之旅', en: '4-Day China-Laos Railway Tour' },
    days: [
      { day: { zh: '第1天', en: 'Day 1' }, content: { zh: '磨丁入境 → 中老铁路体验 → 琅勃拉邦', en: 'Enter via Boten → China-Laos Railway experience → Luang Prabang' }},
      { day: { zh: '第2天', en: 'Day 2' }, content: { zh: '琅勃拉邦古城 → AR历史导览 → 光西瀑布', en: 'Luang Prabang old town → AR history tour → Kuang Si Falls' }},
      { day: { zh: '第3天', en: 'Day 3' }, content: { zh: '铁路至万荣 → 蓝色泻湖 → 热气球', en: 'Railway to Vang Vieng → Blue Lagoon → Hot air balloon' }},
      { day: { zh: '第4天', en: 'Day 4' }, content: { zh: '铁路至万象 → 凯旋门 → 湄公河日落', en: 'Railway to Vientiane → Patuxai → Mekong sunset' }}
    ]
  },
  {
    title: { zh: '五日湄公河日落慢旅行', en: '5-Day Mekong Sunset Slow Journey' },
    days: [
      { day: { zh: '第1天', en: 'Day 1' }, content: { zh: '抵达万象 → 湄公河畔散步 → 夜市小吃打卡', en: 'Arrive Vientiane → Walk along the Mekong riverside → Night market food tour' }},
      { day: { zh: '第2天', en: 'Day 2' }, content: { zh: '搭乘铁路前往万荣 → 南松河日落观景台 → 当地餐厅晚餐', en: 'Take the railway to Vang Vieng → Nam Song River sunset viewpoint → Local dinner' }},
      { day: { zh: '第3天', en: 'Day 3' }, content: { zh: '蓝色泻湖轻松玩水 → 皮划艇体验 → 星空下小镇漫步', en: 'Relax at Blue Lagoon → Kayak experience → Evening walk under the stars' }},
      { day: { zh: '第4天', en: 'Day 4' }, content: { zh: '铁路前往琅勃拉邦 → 老城街区慢逛 → 湄公河日落游船', en: 'Railway to Luang Prabang → Slow walk in the old quarters → Mekong sunset cruise' }},
      { day: { zh: '第5天', en: 'Day 5' }, content: { zh: '清晨市集 → 老挝咖啡品鉴 → 返程', en: 'Morning local market → Lao coffee tasting → Return' }}
    ]
  }
];

let lastRouteIndex = -1;

function renderRouteAtIndex(index) {
  const route = routes[index];
  if (!route) return;

  const lang = currentLang;
  const container = document.getElementById('generatedRoute');
  if (!container) return;

  const t = typeof translations !== 'undefined' ? translations[lang] : null;
  const detailLabel = t?.itin_detail || (lang === 'zh' ? '查看详情' : 'View Details');

  let html = `<div class="route-title">${route.title[lang]}</div><div class="route-timeline">`;
  route.days.forEach(d => {
    html += `<div class="timeline-item">
      <div class="day">${d.day[lang]}</div>
      <div class="content">${d.content[lang]}</div>
    </div>`;
  });
  html += `</div><button class="btn-detail route-detail-btn" onclick="openWeChatModalForRoute(${index})">${detailLabel}</button>`;

  container.innerHTML = html;
  container.classList.add('show');
}

function generateRoute() {
  let index;
  do {
    index = Math.floor(Math.random() * routes.length);
  } while (index === lastRouteIndex && routes.length > 1);
  lastRouteIndex = index;

  renderRouteAtIndex(index);
}

function renderCurrentRoute() {
  if (lastRouteIndex >= 0) {
    const container = document.getElementById('generatedRoute');
    if (container && container.classList.contains('show')) {
      renderRouteAtIndex(lastRouteIndex);
    }
  }
}

function openWeChatModalForRoute(routeIndex) {
  const route = routes[routeIndex];
  if (!route) return;
  const modal = document.getElementById('wechatModal');
  const titleEl = document.getElementById('wechatTitle');
  const detailEl = document.getElementById('wechatDetail');
  if (!modal || !titleEl || !detailEl) return;

  const lang = typeof currentLang !== 'undefined' ? currentLang : 'zh';
  const mainTitle = (typeof translations !== 'undefined' && translations[lang]?.wechat_title)
    ? translations[lang].wechat_title
    : (lang === 'zh' ? '想了解更多？扫码添加微信顾问' : 'Want to know more? Scan to add us on WeChat');

  const bullets = route.days.map(d => `• ${d.day[lang]}: ${d.content[lang]}`).join('<br>');
  const detailHtml = lang === 'zh'
    ? `<strong>行程方案：${route.title[lang]}</strong><br>${bullets}`
    : `<strong>Itinerary: ${route.title[lang]}</strong><br>${bullets}`;

  titleEl.textContent = mainTitle;
  detailEl.innerHTML = detailHtml;
  modal.classList.add('show');
}

// --- Adventure Grid ---
const adventureSpots = [
  { name: { zh: '蓝色泻湖跳水', en: 'Blue Lagoon Diving' }, stars: 3 },
  { name: { zh: '溶洞探险', en: 'Cave Exploration' }, stars: 4 },
  { name: { zh: '热气球飞行', en: 'Hot Air Balloon' }, stars: 2 },
  { name: { zh: '南松河漂流', en: 'Nam Song Rafting' }, stars: 3 },
  { name: { zh: '喀斯特攀岩', en: 'Karst Rock Climbing' }, stars: 5 },
  { name: { zh: '丛林飞跃', en: 'Zip-lining' }, stars: 4 },
  { name: { zh: '皮划艇探险', en: 'Kayak Adventure' }, stars: 3 },
  { name: { zh: '山地自行车', en: 'Mountain Biking' }, stars: 4 }
];

let selectedAdventures = new Set();

function renderAdventureGrid() {
  const grid = document.getElementById('adventureGrid');
  const lang = currentLang;
  
  grid.innerHTML = adventureSpots.map((spot, i) => `
    <div class="adventure-item ${selectedAdventures.has(i) ? 'selected' : ''}" onclick="toggleAdventure(${i})">
      <h4>${spot.name[lang]}</h4>
    </div>
  `).join('');
  
  updateHeartCount();
}

function toggleAdventure(index) {
  if (selectedAdventures.has(index)) {
    selectedAdventures.delete(index);
  } else {
    selectedAdventures.add(index);
  }
  renderAdventureGrid();
}

function updateHeartCount() {
  let total = 0;
  selectedAdventures.forEach(i => {
    total += adventureSpots[i].stars;
  });
  
  document.getElementById('heartCount').textContent = total;
  
  const heartsEl = document.getElementById('adventureHearts');
  const filledHearts = Math.min(Math.floor(total / 28 * 5), 5);
  heartsEl.innerHTML = '♥'.repeat(filledHearts) + '♡'.repeat(5 - filledHearts);
  
  const reward = document.getElementById('coffeeReward');
  if (total >= 28) {
    reward.style.display = 'block';
    reward.style.animation = 'fadeInUp 0.5s ease';
  } else {
    reward.style.display = 'none';
  }
}

// --- Guides Data ---
const guidesData = {
  guide: [
    {
      img: './assets/images/luangprabang-sunset.jpg',
      time: { zh: '8分钟', en: '8 min' },
      date: '2026-01-15',
      title: { zh: '琅勃拉邦三日完美攻略', en: 'Perfect 3-Day Luang Prabang Guide' },
      desc: { zh: '从清晨烹饪到夜市美食，手把手教你玩转这座世界遗产古城', en: 'From morning cooking to night market food, a complete guide to this World Heritage city' },
      content: { 
        zh: '<p>琅勃拉邦是老挝最受欢迎的旅游目的地之一，这座被联合国教科文组织列为世界文化遗产的古城，融合了传统文化与多元建筑风貌。</p><p><strong>第一天：</strong>清晨参加烹饪教学，参观皇宫博物馆，下午前往光西瀑布。</p><p><strong>第二天：</strong>湄公河游船，参观织布村和传统手工艺品市场。</p><p><strong>第三天：</strong>清晨市场购物，传统手工课程，下午自由活动。</p>',
        en: '<p>Luang Prabang is one of the most popular tourist destinations in Laos. This UNESCO World Heritage city blends traditional culture with a diverse architectural landscape.</p><p><strong>Day 1:</strong> Morning cooking class, Royal Palace Museum, afternoon at Kuang Si Falls.</p><p><strong>Day 2:</strong> Mekong River cruise, weaving village and traditional handicraft market.</p><p><strong>Day 3:</strong> Morning market shopping, traditional handicraft class, free afternoon.</p>'
      }
    },
    {
      img: './assets/images/laos-food1.jpg',
      time: { zh: '6分钟', en: '6 min' },
      date: '2026-01-20',
      title: { zh: '老挝美食地图：不可错过的五大美食', en: 'Laos Food Map: Top 5 Must-Try Dishes' },
      desc: { zh: '从Laap到糯米饭，探索老挝最地道的味觉体验', en: 'From Laap to sticky rice, explore the most authentic flavors of Laos' },
      content: {
        zh: '<p>老挝美食以其独特的风味和新鲜的食材而闻名。以下是您在老挝不可错过的五大美食：</p><p><strong>1. Laap（拉普）</strong> - 老挝国菜，碎肉沙拉配香草和辣椒。</p><p><strong>2. 糯米饭</strong> - 老挝人的主食，用竹篓蒸制。</p><p><strong>3. 木瓜沙拉</strong> - 酸辣可口的开胃菜。</p><p><strong>4. 法棍三明治</strong> - 街头常见的便携小吃，口感外脆内软。</p><p><strong>5. 老挝咖啡</strong> - 波罗芬高原出产的优质咖啡。</p>',
        en: '<p>Lao cuisine is renowned for its unique flavors and fresh ingredients. Here are the top 10 must-try foods in Laos:</p><p><strong>1. Laap</strong> - National dish, minced meat salad with herbs and chili.</p><p><strong>2. Sticky Rice</strong> - Staple food, steamed in bamboo baskets.</p><p><strong>3. Papaya Salad</strong> - Spicy and sour appetizer.</p><p><strong>4. Baguette Sandwich</strong> - A popular street snack—crispy outside and soft inside.</p><p><strong>5. Lao Coffee</strong> - Premium coffee from the Bolaven Plateau.</p>'
      }
    },
    {
      img: './assets/images/blue-lagoon2.jpg',
      time: { zh: '5分钟', en: '5 min' },
      date: '2026-01-25',
      title: { zh: '万荣蓝色泻湖探险指南', en: 'Vang Vieng Blue Lagoon Adventure Guide' },
      desc: { zh: '如何选择最适合你的蓝色泻湖，以及周边隐藏的宝藏景点', en: 'How to choose the best blue lagoon for you, plus hidden gem spots nearby' },
      content: {
        zh: '<p>万荣拥有多个蓝色泻湖，每个都有其独特的魅力。以下是详细的探险指南：</p><p><strong>蓝色泻湖1号</strong> - 最受欢迎，设施完善，适合家庭游客。有跳水台和秋千。</p><p><strong>蓝色泻湖2号</strong> - 较为安静，水质更清澈，周围有溶洞可以探索。</p><p><strong>蓝色泻湖3号</strong> - 最原始自然，游客较少，需要一定的探险精神。</p><p><strong>小贴士：</strong>建议早上前往以避开人群，带上防水袋保护电子设备。</p>',
        en: '<p>Vang Vieng has multiple blue lagoons, each with its unique charm. Here is a detailed adventure guide:</p><p><strong>Blue Lagoon 1</strong> - Most popular, well-equipped, family-friendly. Has diving platforms and swings.</p><p><strong>Blue Lagoon 2</strong> - Quieter, clearer water, with caves to explore nearby.</p><p><strong>Blue Lagoon 3</strong> - Most pristine and natural, fewer tourists, requires adventurous spirit.</p><p><strong>Tips:</strong> Visit in the morning to avoid crowds, bring waterproof bags for electronics.</p>'
      }
    }
  ],
  news: [
    {
      img: './assets/images/vangvieng-landscape.jpg',
      time: { zh: '3分钟', en: '3 min' },
      date: '2026-02-10',
      title: { zh: '中老铁路旅游专列正式开通', en: 'China-Laos Railway Tourist Train Officially Launched' },
      desc: { zh: '连接昆明与万象的旅游专列为两国文旅合作注入新动力', en: 'Tourist train connecting Kunming and Vientiane injects new momentum into bilateral tourism cooperation' },
      content: {
        zh: '<p>2026年2月，中老铁路旅游专列正式开通运营。这条连接中国昆明与老挝万象的铁路线，全程仅需10小时，为两国游客提供了全新的出行选择。</p><p>专列配备了豪华观景车厢，沿途可欣赏云南和老挝的壮丽山河。列车还提供AR导览服务，乘客可以通过手机扫描窗外景点获取详细介绍。</p>',
        en: '<p>In February 2026, the China-Laos Railway tourist train officially launched. This railway connecting Kunming, China to Vientiane, Laos takes only 10 hours, offering a new travel option for tourists from both countries.</p><p>The train features luxury observation cars with stunning views of Yunnan and Laos landscapes. AR guide services are available, allowing passengers to scan landmarks through windows for detailed information.</p>'
      }
    },
    {
      img: './assets/images/mekong-sunset2.jpg',
      time: { zh: '4分钟', en: '4 min' },
      date: '2026-02-05',
      title: { zh: '老挝获评2026年亚洲最佳新兴旅游目的地', en: 'Laos Named Best Emerging Tourism Destination in Asia 2026' },
      desc: { zh: '国际旅游组织高度评价老挝在可持续旅游和文化保护方面的努力', en: 'International tourism organizations praise Laos efforts in sustainable tourism and cultural preservation' },
      content: {
        zh: '<p>在最新发布的2026年亚洲旅游报告中，老挝被评为"亚洲最佳新兴旅游目的地"。报告指出，老挝在保护传统文化的同时，积极拥抱数字化转型，为游客提供了独特的旅行体验。</p><p>报告特别提到了AR智慧文旅平台的创新应用，认为这种技术与文化结合的方式为东南亚旅游业树立了新标杆。</p>',
        en: '<p>In the latest 2026 Asia Tourism Report, Laos was named "Best Emerging Tourism Destination in Asia." The report notes that Laos actively embraces digital transformation while preserving traditional culture, offering tourists unique travel experiences.</p><p>The report specifically mentioned the innovative application of AR smart tourism platforms, considering this combination of technology and culture as setting new benchmarks for Southeast Asian tourism.</p>'
      }
    },
    {
      img: './assets/images/laos-coffee.jpg',
      time: { zh: '3分钟', en: '3 min' },
      date: '2026-01-28',
      title: { zh: '老挝咖啡文化节即将举办', en: 'Laos Coffee Culture Festival Coming Soon' },
      desc: { zh: '波罗芬高原将举办首届国际咖啡文化节，展示老挝精品咖啡', en: 'Bolaven Plateau to host first International Coffee Culture Festival showcasing Lao specialty coffee' },
      content: {
        zh: '<p>老挝波罗芬高原将于2026年3月举办首届国际咖啡文化节。作为世界优质咖啡产区之一，老挝咖啡以其独特的风味和有机种植方式受到国际市场的青睐。</p><p>本次文化节将包括咖啡品鉴会、种植园参观、烘焙工坊体验等活动，预计将吸引来自全球的咖啡爱好者和行业专家。</p>',
        en: '<p>The Bolaven Plateau in Laos will host the first International Coffee Culture Festival in March 2026. As one of the world\'s premium coffee regions, Lao coffee is favored in international markets for its unique flavor and organic farming methods.</p><p>The festival will include coffee tasting sessions, plantation tours, roasting workshop experiences, and is expected to attract coffee enthusiasts and industry experts from around the world.</p>'
      }
    }
  ]
};

let currentGuideTab = 'guide';

function switchGuideTab(tab) {
  currentGuideTab = tab;
  document.querySelectorAll('.guide-tab').forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  renderGuides();
}

function renderGuides() {
  const grid = document.getElementById('guideGrid');
  const data = guidesData[currentGuideTab];
  const lang = currentLang;
  
  grid.innerHTML = data.map((item, i) => `
    <div class="guide-card" onclick="openGuide('${currentGuideTab}', ${i})">
      <div class="guide-card-img">
        <img src="${item.img}" alt="${item.title[lang]}" loading="lazy">
        <span class="reading-time">${item.time[lang]}</span>
      </div>
      <div class="guide-card-body">
        <div class="date">${item.date}</div>
        <h3>${item.title[lang]}</h3>
        <p>${item.desc[lang]}</p>
        <span class="read-more">${lang === 'zh' ? '阅读全文 →' : 'Read More →'}</span>
      </div>
    </div>
  `).join('');
}

function openGuide(tab, index) {
  const item = guidesData[tab][index];
  const lang = currentLang;
  
  document.getElementById('guideModalTitle').textContent = item.title[lang];
  document.getElementById('guideModalBody').innerHTML = item.content[lang];
  document.getElementById('guideModal').classList.add('show');
}

function closeGuideModal() {
  document.getElementById('guideModal').classList.remove('show');
}

// Close guide modal on backdrop click
document.getElementById('guideModal').addEventListener('click', function(e) {
  if (e.target === this) closeGuideModal();
});

// --- WeChat QR Modal ---
function openWeChatModalFromElement(el, type) {
  const modal = document.getElementById('wechatModal');
  if (!modal) return;

  const titleEl = document.getElementById('wechatTitle');
  const detailEl = document.getElementById('wechatDetail');
  const lang = typeof currentLang !== 'undefined' ? currentLang : 'zh';

  // 标题优先使用多语言配置
  let mainTitle = (typeof translations !== 'undefined' &&
    translations[lang] &&
    translations[lang].wechat_title)
    ? translations[lang].wechat_title
    : (lang === 'zh'
        ? '想了解更多？扫码添加微信顾问'
        : 'Want to know more? Scan to add us on WeChat');

  let detailHtml = '';

  if (type === 'destination') {
    const card = el.closest('.dest-card');
    if (card) {
      const nameZh = card.querySelector('h3')?.textContent || '';
      const nameEn = card.querySelector('.en-name')?.textContent || '';
      const desc = card.querySelector('p')?.textContent || '';
      const advBadge = card.querySelector('.dest-adv-badge')?.textContent || '';

      if (lang === 'zh') {
        detailHtml = `<strong>目的地：${nameZh}</strong>${advBadge ? '<br>' + advBadge : ''}<br>${desc}`;
      } else {
        const title = nameEn || nameZh;
        detailHtml = `<strong>Destination: ${title}</strong>${advBadge ? '<br>' + advBadge : ''}<br>${desc}`;
      }
    }
  } else if (type === 'nearby') {
    const card = el.closest('.nearby-card');
    if (card) {
      const name = card.querySelector('h4')?.textContent || card.dataset.nearbyName || '';
      const advBadge = card.querySelector('.adv-badge')?.textContent || '';
      const adv = card.dataset.adventure || '';

      if (lang === 'zh') {
        detailHtml = `<strong>景区：${name}</strong>${advBadge ? '<br>' + advBadge : ''}<br>扫码获取详细玩法、开放时间与AR体验说明。`;
      } else {
        detailHtml = `<strong>Attraction: ${name}</strong>${advBadge ? '<br>' + advBadge : ''}<br>Scan for detailed guide, opening hours and AR experience.`;
      }
    }
  } else if (type === 'service') {
    const card = el.closest('.service-card');
    const key = card?.dataset.serviceKey || el.dataset.serviceKey;
    const serviceMap = {
      hotel: { zh: '酒店住宿', en: 'Hotel', descZh: '精选住宿体验', descEn: 'Curated accommodation' },
      ticket: { zh: '景区门票', en: 'Tickets', descZh: '便捷购票服务', descEn: 'Easy ticket booking' },
      show: { zh: '特色演出', en: 'Shows', descZh: '传统文化表演', descEn: 'Traditional performances' },
      guide: { zh: '导游导览', en: 'Guided Tours', descZh: '专业向导服务', descEn: 'Professional guides' },
      souvenir: { zh: '文创特产', en: 'Souvenirs', descZh: '手工艺品精选', descEn: 'Handcrafted souvenirs' }
    };
    const svc = key ? serviceMap[key] : null;
    const name = card ? (card.querySelector('h3')?.textContent || '') : (svc ? svc[lang === 'zh' ? 'zh' : 'en'] : '');
    const desc = card ? (card.querySelector('p')?.textContent || '') : (svc ? (lang === 'zh' ? svc.descZh : svc.descEn) : '');

    if (name || desc) {
      if (lang === 'zh') {
        detailHtml = `<strong>服务：${name}</strong><br>${desc}<br>扫码获取预订方式、价格与专属优惠。`;
      } else {
        detailHtml = `<strong>Service: ${name}</strong><br>${desc}<br>Scan for booking, pricing and exclusive offers.`;
      }
    }
  } else if (type === 'itinerary') {
    const card = el.closest('.itin-card');
    if (card) {
      const name = card.querySelector('h3')?.textContent || '';
      const routeText = card.querySelector('.route span')?.textContent || '';
      const bullets = Array.from(card.querySelectorAll('ul li'))
        .map(li => `• ${li.textContent}`)
        .join('<br>');

      if (lang === 'zh') {
        detailHtml = `<strong>行程方案：${name}</strong><br>${routeText}<br>${bullets}`;
      } else {
        detailHtml = `<strong>Itinerary: ${name}</strong><br>${routeText}<br>${bullets}`;
      }
    }
  }

  if (titleEl && mainTitle) titleEl.textContent = mainTitle;
  if (detailEl) detailEl.innerHTML = detailHtml;

  modal.classList.add('show');
}

function closeWeChatModal() {
  const modal = document.getElementById('wechatModal');
  if (modal) {
    modal.classList.remove('show');
  }
}

// Close WeChat modal on backdrop click
const wechatModalEl = document.getElementById('wechatModal');
if (wechatModalEl) {
  wechatModalEl.addEventListener('click', function(e) {
    if (e.target === this) closeWeChatModal();
  });
}

// --- Adventure Quiz ---
const adventureQuizData = {
  questions: [
    {
      q: { zh: '旅行时你更喜欢？', en: 'What do you prefer when traveling?' },
      options: [
        { text: { zh: '酒店放松、城市漫步', en: 'Hotel relaxation, city strolls' }, score: 1 },
        { text: { zh: '自然风光、轻度徒步', en: 'Natural scenery, light hiking' }, score: 2 },
        { text: { zh: '户外探险、溶洞漂流', en: 'Outdoor adventure, cave rafting' }, score: 3 },
        { text: { zh: '极限运动、攀岩跳伞', en: 'Extreme sports, climbing, skydiving' }, score: 4 }
      ]
    },
    {
      q: { zh: '遇到瀑布/湖泊你会？', en: 'At a waterfall or lake, you would?' },
      options: [
        { text: { zh: '岸边拍照留念', en: 'Take photos from the shore' }, score: 1 },
        { text: { zh: '浅水嬉戏玩水', en: 'Wade in shallow water' }, score: 2 },
        { text: { zh: '游泳、尝试跳水', en: 'Swim, try cliff jumping' }, score: 3 },
        { text: { zh: '攀岩速降、深潜', en: 'Rock climb, rappel, dive' }, score: 4 }
      ]
    },
    {
      q: { zh: '你对未知路线的接受度？', en: 'Your tolerance for unknown routes?' },
      options: [
        { text: { zh: '喜欢熟悉、规划好的路线', en: 'Prefer familiar, planned routes' }, score: 1 },
        { text: { zh: '愿意尝试新事物', en: 'Willing to try new things' }, score: 2 },
        { text: { zh: '主动探索小众景点', en: 'Actively explore hidden gems' }, score: 3 },
        { text: { zh: '追求刺激、不走寻常路', en: 'Seek thrills, off the beaten path' }, score: 4 }
      ]
    }
  ],
  results: [
    { min: 3, max: 4, level: { zh: '安逸型', en: 'Relaxed' }, desc: { zh: '你更喜欢舒适的旅行方式，适合万象、琅勃拉邦等文化休闲目的地。', en: 'You prefer comfortable travel. Great for Vientiane, Luang Prabang and cultural leisure.' } },
    { min: 5, max: 6, level: { zh: '探索型', en: 'Explorer' }, desc: { zh: '你喜欢适度探索，光西瀑布、四千美岛等自然景点很适合你。', en: 'You enjoy moderate exploration. Kuang Si Falls, 4000 Islands suit you well.' } },
    { min: 7, max: 9, level: { zh: '冒险型', en: 'Adventurer' }, desc: { zh: '你有较强的冒险精神！万荣蓝色泻湖、溶洞探险、热气球等你都会喜欢。', en: 'You have strong adventurous spirit! Blue Lagoon, cave exploration, hot air balloons are for you.' } },
    { min: 10, max: 12, level: { zh: '极限型', en: 'Extreme' }, desc: { zh: '你是真正的冒险家！攀岩、丛林飞跃、皮划艇等极限项目等你挑战。', en: 'You are a true adventurer! Rock climbing, zip-lining, kayaking await you.' } }
  ]
};

let adventureQuizAnswers = [];

function openAdventureQuiz() {
  adventureQuizAnswers = [];
  const modal = document.getElementById('adventureQuizModal');
  const questionsEl = document.getElementById('advQuizQuestions');
  const submitBtn = document.getElementById('advQuizSubmit');
  const lang = typeof currentLang !== 'undefined' ? currentLang : 'zh';

  questionsEl.innerHTML = adventureQuizData.questions.map((q, qi) => `
    <div class="adv-quiz-question" data-q="${qi}">
      <h4>${q.q[lang]}</h4>
      ${q.options.map((o, oi) => `
        <button type="button" class="adv-quiz-option" data-q="${qi}" data-score="${o.score}" onclick="selectQuizOption(this)">
          ${o.text[lang]}
        </button>
      `).join('')}
    </div>
  `).join('');

  submitBtn.style.display = 'none';
  modal.classList.add('show');
}

function selectQuizOption(btn) {
  const q = parseInt(btn.dataset.q, 10);
  const score = parseInt(btn.dataset.score, 10);
  adventureQuizAnswers[q] = score;
  btn.closest('.adv-quiz-question').querySelectorAll('.adv-quiz-option').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');

  const submitBtn = document.getElementById('advQuizSubmit');
  if (adventureQuizAnswers.filter(x => x !== undefined).length === adventureQuizData.questions.length) {
    submitBtn.style.display = 'block';
  }
}

function submitAdventureQuiz() {
  const total = adventureQuizAnswers.reduce((a, b) => (a || 0) + (b || 0), 0);
  const lang = typeof currentLang !== 'undefined' ? currentLang : 'zh';
  const result = adventureQuizData.results.find(r => total >= r.min && total <= r.max) || adventureQuizData.results[0];

  const levelEl = document.getElementById('advQuizLevel');
  const descEl = document.getElementById('advQuizDesc');
  const resultEl = document.getElementById('advQuizResult');
  if (levelEl) levelEl.textContent = result.level[lang];
  if (descEl) descEl.textContent = result.desc[lang];
  if (resultEl) {
    resultEl.style.display = 'block';
    document.getElementById('advQuizStartBtn').style.display = 'none';
  }

  closeAdventureQuiz();
  scrollToSection('adventure-quiz-section');
}

function closeAdventureQuiz() {
  document.getElementById('adventureQuizModal').classList.remove('show');
}

function resetAdventureQuiz() {
  document.getElementById('advQuizResult').style.display = 'none';
  document.getElementById('advQuizStartBtn').style.display = 'inline-block';
  openAdventureQuiz();
}

// Close adventure quiz on backdrop click
const advQuizModalEl = document.getElementById('adventureQuizModal');
if (advQuizModalEl) {
  advQuizModalEl.addEventListener('click', function(e) {
    if (e.target === this) closeAdventureQuiz();
  });
}

// --- Keyboard shortcuts ---
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeVideo();
    closeGuideModal();
    closeAR();
    closePOI();
    closeWeChatModal();
    closeAdventureQuiz();
  }
});
