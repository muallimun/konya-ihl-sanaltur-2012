(async function () {
  "use strict";

  const TILE_EXT = "webp";
  const res = await fetch("tour_data.json");
  const tour = await res.json();

  const sceneTitleEl = document.getElementById("sceneTitle");
  const sceneCountEl = document.getElementById("sceneCount");
  const thumbListEl = document.getElementById("thumbList");
  const thumbDrawer = document.getElementById("thumbDrawer");
  const drawerToggle = document.getElementById("drawerToggle");
  const drawerClose = document.getElementById("drawerClose");
  const btnMenuTop = document.getElementById("btnMenuTop");
  const bgAudio = document.getElementById("bgAudio");

  const btnFsOpen = document.getElementById("btnFsOpen");
  const btnFsClose = document.getElementById("btnFsClose");
  const btnSoundOn = document.getElementById("btnSoundOn");
  const btnSoundOff = document.getElementById("btnSoundOff");
  const btnAutoOn = document.getElementById("btnAutoOn");
  const btnAutoOff = document.getElementById("btnAutoOff");

  sceneCountEl.textContent = String(tour.sceneOrder.length);

  let viewer = null;
  let isAutoRotating = false;
  let introPlayed = false;
  let soundWanted = true;
  let audioStarted = false;

  const hashScene = window.location.hash.replace("#", "").trim();
  const startSceneId = tour.scenes[hashScene] ? hashScene : tour.firstScene;

  function setDrawerOpen(open) {
    thumbDrawer.classList.toggle("open", open);
    drawerToggle.setAttribute("aria-expanded", String(open));
    btnMenuTop.setAttribute("aria-expanded", String(open));
  }

  function toggleDrawer() {
    setDrawerOpen(!thumbDrawer.classList.contains("open"));
  }

  drawerToggle.addEventListener("click", toggleDrawer);
  btnMenuTop.addEventListener("click", toggleDrawer);
  drawerClose.addEventListener("click", () => setDrawerOpen(false));

  function createHotspotElement(hotSpotDiv, args) {
    hotSpotDiv.setAttribute("tabindex", "0");
    hotSpotDiv.setAttribute("role", "button");
    hotSpotDiv.setAttribute("aria-label", args.text);

    const sprite = document.createElement("div");
    sprite.className = "hotspot-sprite";
    hotSpotDiv.appendChild(sprite);

    const tip = document.createElement("div");
    tip.className = "hotspot-tooltip";
    tip.textContent = args.text;
    hotSpotDiv.appendChild(tip);

    hotSpotDiv.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        loadScene(args.target);
      }
    });
  }

  // Pannellum sahne sözlüğü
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
        type: "scene",
        sceneId: hs.target,
        cssClass: "custom-hotspot",
        createTooltipFunc: createHotspotElement,
        createTooltipArgs: { text: hs.text, target: hs.target },
      })),
    };
  }

  viewer = pannellum.viewer("panorama", {
    default: {
      firstScene: startSceneId,
      sceneFadeDuration: 900,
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
    sceneTitleEl.textContent = s.title;
    document.title = `${s.title} — ${tour.tourTitle}`;

    if (window.location.hash !== `#${sid}`) {
      history.replaceState(null, "", `#${sid}`);
    }

    document.querySelectorAll(".thumb-item").forEach((el) => {
      const active = el.dataset.scene === sid;
      el.classList.toggle("active", active);
      if (active) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  function loadScene(sid) {
    if (!tour.scenes[sid]) return;
    const s = tour.scenes[sid];
    viewer.loadScene(sid, s.pitch, s.yaw, s.hfov);
    updateUIForScene(sid);
    if (isAutoRotating) {
      setTimeout(() => viewer.startAutoRotate(-5), 1000);
    }
  }

  // Küçük resim listesi
  for (const sid of tour.sceneOrder) {
    const s = tour.scenes[sid];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "thumb-item";
    btn.dataset.scene = sid;
    btn.innerHTML = `
      <img src="${s.thumb}" alt="${s.title}" loading="lazy" />
      <span class="thumb-caption">${s.title}</span>
    `;
    btn.addEventListener("click", () => {
      loadScene(sid);
      if (window.innerWidth <= 768) {
        setDrawerOpen(false);
      }
    });
    thumbListEl.appendChild(btn);
  }

  viewer.on("scenechange", (sid) => updateUIForScene(sid));

  viewer.on("load", () => {
    const currentId = viewer.getScene();
    updateUIForScene(currentId);

    if (!introPlayed && !hashScene) {
      introPlayed = true;
      const s = tour.scenes[currentId];
      setTimeout(() => {
        viewer.lookAt(s.pitch, s.yaw, s.hfov, 2400);
        setTimeout(() => setAutoRotate(true), 2500);
      }, 500);
    } else if (isAutoRotating) {
      viewer.startAutoRotate(-5);
    }
  });

  function setAutoRotate(enabled) {
    isAutoRotating = enabled;
    if (enabled) {
      viewer.startAutoRotate(-5);
      btnAutoOn.classList.add("hidden");
      btnAutoOff.classList.remove("hidden");
    } else {
      viewer.stopAutoRotate();
      btnAutoOn.classList.remove("hidden");
      btnAutoOff.classList.add("hidden");
    }
  }

  function syncSoundButtons(playing) {
    btnSoundOn.classList.toggle("hidden", playing);
    btnSoundOff.classList.toggle("hidden", !playing);
  }

  async function playMusic() {
    soundWanted = true;
    try {
      await bgAudio.play();
      audioStarted = true;
      syncSoundButtons(true);
    } catch {
      syncSoundButtons(false);
    }
  }

  function stopMusic() {
    soundWanted = false;
    bgAudio.pause();
    syncSoundButtons(false);
  }

  function unlockAudioOnFirstGesture() {
    if (soundWanted && !audioStarted) {
      playMusic();
    }
    window.removeEventListener("pointerdown", unlockAudioOnFirstGesture);
    window.removeEventListener("keydown", unlockAudioOnFirstGesture);
  }
  window.addEventListener("pointerdown", unlockAudioOnFirstGesture, { passive: true });
  window.addEventListener("keydown", unlockAudioOnFirstGesture, { passive: true });
  syncSoundButtons(false);

  // iPhone Safari gibi tam ekran desteklemeyen cihazlarda butonu gizle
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

  // Basılı tutmalı hareketler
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
        if (isAutoRotating) setAutoRotate(false);
        activeMoveAction = action;
        moveStep();
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
        btn.addEventListener(ev, stopContinuousMove);
      });
    } else {
      btn.addEventListener("click", () => {
        if (action === "home") {
          const s = tour.scenes[viewer.getScene()];
          if (s) viewer.lookAt(s.pitch, s.yaw, s.hfov, 800);
        } else if (action === "openfs") {
          const el = document.documentElement;
          (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
        } else if (action === "closefs") {
          (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
        } else if (action === "soundon") {
          playMusic();
        } else if (action === "soundoff") {
          stopMusic();
        } else if (action === "autoon") {
          setAutoRotate(true);
        } else if (action === "autooff") {
          setAutoRotate(false);
        }
      });
    }
  });

  window.addEventListener("keydown", (e) => {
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
})();
