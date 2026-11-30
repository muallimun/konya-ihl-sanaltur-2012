(async function () {
  "use strict";

  const TILE_EXT = "webp";
  const res = await fetch("tour_data.json?v=1e6e1fcc", { cache: "no-cache" });
  const tour = await res.json();

  const preloader = document.getElementById("preloader");
  const sceneTitleEl = document.getElementById("sceneTitle");
  const sceneProgressEl = document.getElementById("sceneProgress");
  const sceneCountEl = document.getElementById("sceneCount");
  const thumbListEl = document.getElementById("thumbList");
  const thumbEmptyEl = document.getElementById("thumbEmpty");
  const sceneSearchEl = document.getElementById("sceneSearch");
  const thumbDrawer = document.getElementById("thumbDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const drawerToggle = document.getElementById("drawerToggle");
  const drawerClose = document.getElementById("drawerClose");
  const btnMenuTop = document.getElementById("btnMenuTop");
  const btnPrevScene = document.getElementById("btnPrevScene");
  const btnNextScene = document.getElementById("btnNextScene");
  const btnShare = document.getElementById("btnShare");
  const toastEl = document.getElementById("toast");
  const bgAudio = document.getElementById("bgAudio");

  const btnFsOpen = document.getElementById("btnFsOpen");
  const btnFsClose = document.getElementById("btnFsClose");
  const btnSoundOn = document.getElementById("btnSoundOn");
  const btnSoundOff = document.getElementById("btnSoundOff");
  const btnAutoOn = document.getElementById("btnAutoOn");
  const btnAutoOff = document.getElementById("btnAutoOff");

  const totalScenes = tour.sceneOrder.length;
  sceneCountEl.textContent = String(totalScenes);

  let viewer = null;
  let isAutoRotating = false;
  let introPlayed = false;
  let soundWanted = true;
  let audioStarted = false;
  let toastTimer = null;

  const hashScene = window.location.hash.replace("#", "").trim();
  const startSceneId = tour.scenes[hashScene] ? hashScene : tour.firstScene;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  function hidePreloader() {
    if (preloader && !preloader.classList.contains("done")) {
      preloader.classList.add("done");
      preloader.setAttribute("aria-hidden", "true");
    }
  }
  // Güvenlik zaman aşımı (ağ yavaşsa ekranı kilitlemez)
  setTimeout(hidePreloader, 4500);

  function setDrawerOpen(open) {
    thumbDrawer.classList.toggle("open", open);
    drawerBackdrop.classList.toggle("open", open);
    drawerToggle.setAttribute("aria-expanded", String(open));
    btnMenuTop.setAttribute("aria-expanded", String(open));
    drawerBackdrop.setAttribute("aria-hidden", String(!open));
  }

  function toggleDrawer() {
    setDrawerOpen(!thumbDrawer.classList.contains("open"));
  }

  drawerToggle.addEventListener("click", toggleDrawer);
  btnMenuTop.addEventListener("click", toggleDrawer);
  drawerClose.addEventListener("click", () => setDrawerOpen(false));
  drawerBackdrop.addEventListener("click", () => setDrawerOpen(false));

  // Tıklanabilir birleşik geçiş noktası (İkon + Etiket birlikte)
  function createHotspotElement(hotSpotDiv, args) {
    const hit = document.createElement("div");
    hit.className = "hotspot-hit";
    hit.setAttribute("tabindex", "0");
    hit.setAttribute("role", "button");
    hit.setAttribute("aria-label", `${args.text} bölümüne git`);

    const iconWrap = document.createElement("div");
    iconWrap.className = "hotspot-icon-wrap";

    const pulse = document.createElement("span");
    pulse.className = "hotspot-pulse";
    iconWrap.appendChild(pulse);

    const sprite = document.createElement("div");
    sprite.className = "hotspot-sprite";
    iconWrap.appendChild(sprite);

    const tip = document.createElement("span");
    tip.className = "hotspot-tooltip";
    tip.innerHTML = `<span class="hotspot-label">${args.text}</span><span class="hotspot-arrow" aria-hidden="true">&#8594;</span>`;

    hit.appendChild(iconWrap);
    hit.appendChild(tip);
    hotSpotDiv.appendChild(hit);

    let touchStartX = 0;
    let touchStartY = 0;
    let lastTouchNav = 0;

    // Pannellum sürükleme katmanının tıklamayı/imleci yakalamasını engelle
    hit.addEventListener("mousedown", (e) => {
      e.stopPropagation();
    });
    hit.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
    });

    hit.addEventListener(
      "touchstart",
      (e) => {
        e.stopPropagation();
        if (e.touches && e.touches[0]) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      },
      { passive: true }
    );

    hit.addEventListener("touchend", (e) => {
      e.stopPropagation();
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dist = Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY);
      if (dist < 14) {
        e.preventDefault();
        lastTouchNav = Date.now();
        loadScene(args.target);
      }
    });

    hit.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (Date.now() - lastTouchNav < 400) return;
      loadScene(args.target);
    });

    hit.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        loadScene(args.target);
      }
    });
  }

  // Pannellum sahne sözlüğü (type:"info" ile çift tetiklenme önlenir, geçişi biz yönetiriz)
  const pannellumScenes = {};
  for (const sid of tour.sceneOrder) {
    const s = tour.scenes[sid];
    const isInitialIntro = sid === startSceneId && !hashScene;

    pannellumScenes[sid] = {
      type: "multires",
      pitch: isInitialIntro ? -80 : s.pitch,
      yaw: s.yaw,
      hfov: isInitialIntro ? 120 : s.hfov,
      minHfov: 38,
      maxHfov: 120,
      multiRes: {
        basePath: `./tiles/${sid}`,
        path: "/%s/%l/%y_%x",
        fallbackPath: "/%s/1/0_0",
        extension: TILE_EXT,
        tileResolution: s.tileResolution,
        maxLevel: s.maxLevel,
        cubeResolution: s.cubeResolution,
      },
      hotSpots: s.hotspots.map((hs) => ({
        pitch: hs.pitch,
        yaw: hs.yaw,
        type: "info",
        cssClass: "custom-hotspot",
        createTooltipFunc: createHotspotElement,
        createTooltipArgs: { text: hs.text, target: hs.target },
      })),
    };
  }

  viewer = pannellum.viewer("panorama", {
    default: {
      firstScene: startSceneId,
      sceneFadeDuration: 850,
      autoLoad: true,
      showControls: false,
      compass: false,
      mouseZoom: true,
      draggable: true,
      keyboardZoom: true,
      hfov: 100,
      minHfov: 38,
      maxHfov: 120,
    },
    scenes: pannellumScenes,
  });

  function updateUIForScene(sid) {
    const s = tour.scenes[sid];
    if (!s) return;
    const idx = tour.sceneOrder.indexOf(sid);

    sceneTitleEl.textContent = s.title;
    sceneProgressEl.textContent = `${idx + 1} / ${totalScenes}`;
    document.title = `${s.title} — ${tour.tourTitle}`;

    if (window.location.hash !== `#${sid}`) {
      history.replaceState(null, "", `#${sid}`);
    }

    document.querySelectorAll(".thumb-item").forEach((el) => {
      const active = el.dataset.scene === sid;
      el.classList.toggle("active", active);
      if (active && thumbDrawer.classList.contains("open")) {
        el.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    });
  }

  function loadScene(sid) {
    if (!tour.scenes[sid]) return;
    const s = tour.scenes[sid];
    viewer.loadScene(sid, s.pitch, s.yaw, s.hfov);
    updateUIForScene(sid);
    if (isAutoRotating) {
      setTimeout(() => viewer.startAutoRotate(-5), 950);
    }
  }

  function stepScene(delta) {
    const currentId = viewer.getScene() || startSceneId;
    const idx = tour.sceneOrder.indexOf(currentId);
    const nextIdx = (idx + delta + totalScenes) % totalScenes;
    loadScene(tour.sceneOrder[nextIdx]);
  }

  btnPrevScene.addEventListener("click", () => stepScene(-1));
  btnNextScene.addEventListener("click", () => stepScene(1));

  // Bölüm bağlantısını kopyala
  btnShare.addEventListener("click", async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const tmp = document.createElement("textarea");
        tmp.value = url;
        tmp.style.position = "fixed";
        tmp.style.opacity = "0";
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        tmp.remove();
      }
      showToast("Bölüm bağlantısı kopyalandı");
    } catch {
      showToast("Bağlantı adres çubuğundan kopyalanabilir");
    }
  });

  // Sol küçük resim listesini oluştur
  const thumbButtons = [];
  tour.sceneOrder.forEach((sid, idx) => {
    const s = tour.scenes[sid];
    const numStr = String(idx + 1).padStart(2, "0");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "thumb-item";
    btn.dataset.scene = sid;
    btn.dataset.search = `${numStr} ${s.title}`.toLocaleLowerCase("tr-TR");
    btn.innerHTML = `
      <div class="thumb-img-wrap">
        <img src="${s.thumb}" alt="${s.title}" loading="lazy" />
        <span class="thumb-num">${numStr}</span>
      </div>
      <span class="thumb-caption">${s.title}</span>
    `;
    btn.addEventListener("click", () => {
      loadScene(sid);
      setDrawerOpen(false);
    });
    thumbListEl.appendChild(btn);
    thumbButtons.push(btn);
  });

  // Bölüm arama filtresi
  sceneSearchEl.addEventListener("input", () => {
    const q = sceneSearchEl.value.trim().toLocaleLowerCase("tr-TR");
    let visibleCount = 0;
    for (const btn of thumbButtons) {
      const match = !q || btn.dataset.search.includes(q);
      btn.classList.toggle("hidden", !match);
      if (match) visibleCount++;
    }
    thumbEmptyEl.classList.toggle("hidden", visibleCount > 0);
  });

  viewer.on("scenechange", (sid) => updateUIForScene(sid));

  viewer.on("load", () => {
    hidePreloader();
    const currentId = viewer.getScene();
    updateUIForScene(currentId);

    if (!introPlayed && !hashScene) {
      introPlayed = true;
      const s = tour.scenes[currentId];
      setTimeout(() => {
        viewer.lookAt(s.pitch, s.yaw, s.hfov, 2300);
        setTimeout(() => setAutoRotate(true, false), 2400);
      }, 450);
    } else if (isAutoRotating) {
      viewer.startAutoRotate(-5);
    }
  });

  function setAutoRotate(enabled, notify = true) {
    isAutoRotating = enabled;
    if (enabled) {
      viewer.startAutoRotate(-5);
      btnAutoOn.classList.add("hidden");
      btnAutoOff.classList.remove("hidden");
      if (notify) showToast("Otomatik dönüş başlatıldı");
    } else {
      viewer.stopAutoRotate();
      btnAutoOn.classList.remove("hidden");
      btnAutoOff.classList.add("hidden");
      if (notify) showToast("Otomatik dönüş durduruldu");
    }
  }

  function syncSoundButtons(playing) {
    btnSoundOn.classList.toggle("hidden", playing);
    btnSoundOff.classList.toggle("hidden", !playing);
  }

  async function playMusic(notify = false) {
    soundWanted = true;
    try {
      await bgAudio.play();
      audioStarted = true;
      syncSoundButtons(true);
      if (notify) showToast("Fon müziği açıldı");
    } catch {
      syncSoundButtons(false);
    }
  }

  function stopMusic(notify = false) {
    soundWanted = false;
    audioStarted = true;
    bgAudio.pause();
    syncSoundButtons(false);
    if (notify) showToast("Fon müziği kapatıldı");
  }

  function unlockAudioOnFirstGesture(e) {
    if (e.target && e.target.closest && e.target.closest("#controlBar")) {
      window.removeEventListener("pointerdown", unlockAudioOnFirstGesture);
      window.removeEventListener("keydown", unlockAudioOnFirstGesture);
      return;
    }
    if (soundWanted && !audioStarted) {
      playMusic(false);
    }
    window.removeEventListener("pointerdown", unlockAudioOnFirstGesture);
    window.removeEventListener("keydown", unlockAudioOnFirstGesture);
  }
  window.addEventListener("pointerdown", unlockAudioOnFirstGesture, { passive: true });
  window.addEventListener("keydown", unlockAudioOnFirstGesture, { passive: true });
  syncSoundButtons(false);

  // Tam ekran desteği (iPhone Safari gibi desteklemeyen cihazlarda gizle)
  const canFullscreen = Boolean(
    document.fullscreenEnabled ||
    document.webkitFullscreenEnabled ||
    document.documentElement.requestFullscreen ||
    document.documentElement.webkitRequestFullscreen
  );
  if (!canFullscreen) {
    btnFsOpen.classList.add("hidden");
    btnFsClose.classList.add("hidden");
  }

  function syncFullscreenButtons() {
    if (!canFullscreen) return;
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    btnFsOpen.classList.toggle("hidden", isFs);
    btnFsClose.classList.toggle("hidden", !isFs);
  }
  document.addEventListener("fullscreenchange", syncFullscreenButtons);
  document.addEventListener("webkitfullscreenchange", syncFullscreenButtons);

  // Basılı tutmalı sürekli hareketler
  let activeMoveAction = null;
  let rafId = null;

  function moveStep() {
    if (!activeMoveAction || !viewer) return;
    if (activeMoveAction === "in") {
      viewer.setHfov(Math.max(38, viewer.getHfov() - 1.2), false);
    } else if (activeMoveAction === "out") {
      viewer.setHfov(Math.min(120, viewer.getHfov() + 1.2), false);
    } else if (activeMoveAction === "left") {
      viewer.setYaw(viewer.getYaw() - 1.6, false);
    } else if (activeMoveAction === "right") {
      viewer.setYaw(viewer.getYaw() + 1.6, false);
    } else if (activeMoveAction === "up") {
      viewer.setPitch(Math.min(90, viewer.getPitch() + 1.3), false);
    } else if (activeMoveAction === "down") {
      viewer.setPitch(Math.max(-90, viewer.getPitch() - 1.3), false);
    }
    rafId = requestAnimationFrame(moveStep);
  }

  function stopContinuousMove() {
    activeMoveAction = null;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  const continuousActions = new Set(["in", "out", "left", "right", "up", "down"]);

  document.querySelectorAll(".ctrl-btn").forEach((btn) => {
    const action = btn.dataset.action;

    if (continuousActions.has(action)) {
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (isAutoRotating) setAutoRotate(false, false);
        activeMoveAction = action;
        moveStep();
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
        btn.addEventListener(ev, stopContinuousMove);
      });
    } else {
      btn.addEventListener("click", () => {
        if (action === "home") {
          const firstId = tour.firstScene;
          const firstScene = tour.scenes[firstId];
          setDrawerOpen(false);
          if (viewer.getScene() !== firstId) {
            loadScene(firstId);
            showToast("Başlangıç noktasına dönüldü");
          } else if (firstScene) {
            if (isAutoRotating) viewer.stopAutoRotate();
            viewer.lookAt(firstScene.pitch, firstScene.yaw, firstScene.hfov, 800);
            if (isAutoRotating) {
              setTimeout(() => viewer.startAutoRotate(-5), 900);
            }
            showToast("Başlangıç açısına dönüldü");
          }
        } else if (action === "openfs") {
          const el = document.documentElement;
          (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
        } else if (action === "closefs") {
          (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
        } else if (action === "soundon") {
          playMusic(true);
        } else if (action === "soundoff") {
          stopMusic(true);
        } else if (action === "autoon") {
          setAutoRotate(true, true);
        } else if (action === "autooff") {
          setAutoRotate(false, true);
        }
      });
    }
  });

  window.addEventListener("keydown", (e) => {
    if (document.activeElement === sceneSearchEl) {
      if (e.key === "Escape") {
        sceneSearchEl.blur();
        setDrawerOpen(false);
      }
      return;
    }
    if (e.key === "Escape") setDrawerOpen(false);
    if (e.key.toLowerCase() === "m") toggleDrawer();
  });

  window.addEventListener("hashchange", () => {
    const sid = window.location.hash.replace("#", "").trim();
    if (sid && tour.scenes[sid] && sid !== viewer.getScene()) {
      loadScene(sid);
    }
  });

  updateUIForScene(startSceneId);

  // === Vefa ve Teşekkür Penceresi ===
  const aboutModal = document.getElementById("aboutModal");
  const btnAbout = document.getElementById("btnAbout");
  const aboutClose = document.getElementById("aboutClose");
  const drawerCreditBtn = document.getElementById("drawerCreditBtn");

  function setAboutOpen(open) {
    if (!aboutModal) return;
    aboutModal.classList.toggle("open", open);
    aboutModal.setAttribute("aria-hidden", String(!open));
  }

  if (btnAbout) {
    btnAbout.addEventListener("click", () => {
      setDrawerOpen(false);
      setAboutOpen(true);
    });
  }

  if (drawerCreditBtn) {
    drawerCreditBtn.addEventListener("click", () => {
      setDrawerOpen(false);
      setAboutOpen(true);
    });
  }

  if (aboutClose) {
    aboutClose.addEventListener("click", () => setAboutOpen(false));
  }

  if (aboutModal) {
    aboutModal.addEventListener("click", (e) => {
      if (e.target === aboutModal) setAboutOpen(false);
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && aboutModal && aboutModal.classList.contains("open")) {
      setAboutOpen(false);
    }
  });

})();
