document.addEventListener("DOMContentLoaded", () => {
  const weddingDate = new Date("2027-02-14T00:00:00+05:30");
  const welcome = document.querySelector("#welcome");
  const openButton = document.querySelector("#openInvitation");
  const audio = document.querySelector("#weddingSong");
  const soundButton = document.querySelector("#soundButton");
  const petalLayer = document.querySelector("#petalLayer");
  const petalCanvas = document.querySelector("#petalCanvas");
  const petalContext = petalCanvas?.getContext("2d");
  const toast = document.querySelector("#toast");
  const countdownFields = {
    days: document.querySelector("#days"),
    hours: document.querySelector("#hours"),
    minutes: document.querySelector("#minutes"),
    seconds: document.querySelector("#seconds"),
  };

  let toastTimer;
  let popperTimer;
  let petalAnimationFrame;
  let particles = [];
  let canvasWidth = 0;
  let canvasHeight = 0;
  const flowerAssetsReady = Promise.all(
    [
      ["assets/petal-rose.png", "petal"],
      ["assets/petal-marigold.png", "petal"],
      ["assets/flower-jasmine.png", "flower"],
    ].map(([source, type]) => new Promise((resolve) => {
      const image = new Image();
      image.decoding = "async";
      image.addEventListener("load", () => resolve({ image, type }), { once: true });
      image.addEventListener("error", () => resolve(null), { once: true });
      image.src = source;
    }))
  ).then((assets) => assets.filter(Boolean));

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  async function playMusic() {
    if (!audio || !soundButton) return;
    audio.volume = 0.42;
    try {
      await audio.play();
      soundButton.setAttribute("aria-pressed", "true");
      soundButton.setAttribute("aria-label", "Pause music");
    } catch (error) {
      showToast("Tap Music to start the song");
    }
  }

  function pauseMusic() {
    if (!audio || !soundButton) return;
    audio.pause();
    soundButton.setAttribute("aria-pressed", "false");
    soundButton.setAttribute("aria-label", "Play music");
  }

  function resizePetalCanvas() {
    if (!petalCanvas || !petalContext) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    petalCanvas.width = Math.round(canvasWidth * ratio);
    petalCanvas.height = Math.round(canvasHeight * ratio);
    petalContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function createParticle(side, asset, delayed) {
    const depth = 0.62 + Math.random() * 0.9;
    const baseAngle = side === "left" ? -1.03 : -2.11;
    const angle = baseAngle + (Math.random() - 0.5) * 0.95;
    const speed = (delayed ? 7 : 12) + Math.random() * (delayed ? 9 : 15);
    const size = (asset.type === "flower" ? 34 : 44) + Math.random() * (asset.type === "flower" ? 38 : 54);
    return {
      image: asset.image,
      type: asset.type,
      x: side === "left" ? Math.max(30, canvasWidth * 0.075) : Math.min(canvasWidth - 30, canvasWidth * 0.925),
      y: canvasHeight - 56,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - Math.random() * 4,
      gravity: 0.2 + Math.random() * 0.13,
      drag: 0.992 + Math.random() * 0.005,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.23,
      flutter: 0.12 + Math.random() * 0.16,
      flutterPhase: Math.random() * Math.PI * 2,
      size: size * depth,
      depth,
      age: 0,
      delay: delayed ? 22 + Math.random() * 62 : Math.random() * 10,
      life: 270 + Math.random() * 190,
      windPhase: Math.random() * Math.PI * 2,
    };
  }

  function drawPetalFrame() {
    if (!petalContext) return;
    petalContext.clearRect(0, 0, canvasWidth, canvasHeight);

    particles.forEach((particle) => {
      particle.age += 1;
      if (particle.age <= particle.delay) return;
      const activeAge = particle.age - particle.delay;
      particle.vx *= particle.drag;
      particle.vy = particle.vy * particle.drag + particle.gravity;
      particle.vx += Math.sin(activeAge * 0.018 + particle.windPhase) * 0.022;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.rotation += particle.rotationSpeed;

      const fadeStart = particle.life * 0.72;
      const opacity = activeAge < fadeStart ? 1 : Math.max(0, 1 - (activeAge - fadeStart) / (particle.life - fadeStart));
      const flip = Math.cos(activeAge * particle.flutter + particle.flutterPhase);
      const width = particle.type === "flower" ? particle.size : particle.size * 1.35;
      const height = particle.type === "flower" ? particle.size : particle.size * 0.9;

      petalContext.save();
      petalContext.globalAlpha = opacity * Math.min(1, activeAge / 7);
      petalContext.translate(particle.x, particle.y);
      petalContext.rotate(particle.rotation);
      petalContext.scale(flip, 1);
      petalContext.filter = particle.depth < 0.82 ? "blur(0.7px)" : "none";
      petalContext.shadowColor = "rgba(49, 22, 14, 0.2)";
      petalContext.shadowBlur = particle.depth * 3;
      petalContext.drawImage(particle.image, -width / 2, -height / 2, width, height);
      petalContext.restore();
    });

    particles = particles.filter((particle) => {
      const activeAge = particle.age - particle.delay;
      return activeAge < particle.life && particle.y < canvasHeight + 120 && particle.x > -140 && particle.x < canvasWidth + 140;
    });

    if (particles.length) {
      petalAnimationFrame = window.requestAnimationFrame(drawPetalFrame);
    } else {
      petalContext.clearRect(0, 0, canvasWidth, canvasHeight);
    }
  }

  async function launchPetals() {
    if (!petalLayer || !petalContext || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const assets = await flowerAssetsReady;
    if (!assets.length) return;
    resizePetalCanvas();
    window.cancelAnimationFrame(petalAnimationFrame);
    const total = window.innerWidth < 700 ? 118 : 190;
    particles = Array.from({ length: total }, (_, index) => {
      const side = index % 2 === 0 ? "left" : "right";
      const asset = assets[Math.floor(Math.random() * assets.length)];
      return createParticle(side, asset, index > total * 0.72);
    }).sort((a, b) => a.depth - b.depth);

    petalLayer.classList.remove("is-firing");
    void petalLayer.offsetWidth;
    petalLayer.classList.add("is-firing");
    window.clearTimeout(popperTimer);
    popperTimer = window.setTimeout(() => petalLayer.classList.remove("is-firing"), 1900);
    drawPetalFrame();
  }

  function openInvitation() {
    if (!welcome || welcome.classList.contains("is-opening")) return;
    welcome.classList.add("is-opening");
    document.body.classList.remove("is-locked");
    playMusic();
    window.setTimeout(launchPetals, 300);
    window.setTimeout(() => {
      welcome.classList.add("is-open");
      document.querySelector("#home")?.focus({ preventScroll: true });
    }, 1450);
  }

  function updateCountdown() {
    const remaining = Math.max(weddingDate.getTime() - Date.now(), 0);
    const values = {
      days: Math.floor(remaining / 86400000),
      hours: Math.floor((remaining % 86400000) / 3600000),
      minutes: Math.floor((remaining % 3600000) / 60000),
      seconds: Math.floor((remaining % 60000) / 1000),
    };
    Object.entries(values).forEach(([key, value]) => {
      if (countdownFields[key]) countdownFields[key].textContent = String(value).padStart(2, "0");
    });
  }

  function downloadCalendarInvite() {
    const calendar = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "PRODID:-//Vinu and Anjali//Wedding Invitation//EN",
      "BEGIN:VEVENT",
      "UID:vinu-anjali-wedding-20270214@invitation",
      "DTSTAMP:20261213T000000Z",
      "DTSTART;VALUE=DATE:20270214",
      "DTEND;VALUE=DATE:20270215",
      "SUMMARY:Vinu and Anjali's Wedding",
      "LOCATION:Wedding venue - https://maps.app.goo.gl/ShXw5GcYE9skcdmD7",
      "DESCRIPTION:Join Vinu Ramachandran and Anjali as they celebrate their wedding.",
      "URL:https://maps.app.goo.gl/ShXw5GcYE9skcdmD7",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const file = new Blob([calendar], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "vinu-anjali-wedding.ics";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
    showToast("Calendar invitation downloaded");
  }

  async function shareInvitation() {
    const shareData = {
      title: "Vinu & Anjali | Wedding Invitation",
      text: "Join Vinu and Anjali for their wedding on 14 February 2027.",
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Invitation link copied");
      }
    } catch (error) {
      if (error?.name !== "AbortError") showToast("Share this page from your browser menu");
    }
  }

  openButton?.addEventListener("click", openInvitation);
  soundButton?.addEventListener("click", () => (audio?.paused ? playMusic() : pauseMusic()));
  document.querySelector("#addCalendar")?.addEventListener("click", downloadCalendarInvite);
  document.querySelector("#shareInvite")?.addEventListener("click", shareInvitation);
  document.querySelector("#replayPetals")?.addEventListener("click", launchPetals);

  const observer = new IntersectionObserver(
    (entries) => entries.forEach((entry) => entry.isIntersecting && entry.target.classList.add("is-visible")),
    { threshold: 0.14 }
  );
  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

  updateCountdown();
  window.setInterval(updateCountdown, 1000);
});
