const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const revealItems = document.querySelectorAll("[data-reveal]");
const telemetry = document.querySelector(".telemetry");
const metricValues = document.querySelectorAll(".metric-value");

revealItems.forEach((item) => {
  [...item.children].forEach((child, index) => {
    child.style.setProperty("--reveal-delay", `${index * 55}ms`);
  });
});

function setMetricValuesToFinal() {
  metricValues.forEach((value) => {
    value.textContent = Number(value.dataset.value).toFixed(2);
  });
}

function wakeTelemetry() {
  if (!telemetry || telemetry.classList.contains("is-awake")) return;

  telemetry.classList.add("is-awake");

  metricValues.forEach((value, index) => {
    const target = Number(value.dataset.value);
    const duration = 620 + index * 70;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      value.textContent = (target * eased).toFixed(2);

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        value.textContent = target.toFixed(2);
      }
    }

    requestAnimationFrame(tick);
  });
}

if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
  revealItems.forEach((item) => item.classList.add("is-visible"));
  setMetricValuesToFinal();
  telemetry?.classList.add("is-awake");
} else {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px 34% 0px", threshold: 0.08 },
  );

  revealItems.forEach((item) => revealObserver.observe(item));

  metricValues.forEach((value) => {
    value.textContent = "00.00";
  });

  const telemetryObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          wakeTelemetry();
          telemetryObserver.disconnect();
        }
      });
    },
    { rootMargin: "45% 0px 45% 0px", threshold: 0.01 },
  );

  if (telemetry) {
    telemetryObserver.observe(telemetry);
  }
}

const canvas = document.querySelector(".flight-canvas");
const context = canvas?.getContext("2d");
let animationFrame = 0;
let particles = [];

function resizeCanvas() {
  if (!canvas || !context) return;

  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.floor(rect.width * ratio);
  canvas.height = Math.floor(rect.height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);

  const count = Math.max(34, Math.floor(rect.width / 24));
  particles = Array.from({ length: count }, (_, index) => ({
    x: (index / count) * rect.width,
    y: 80 + Math.random() * Math.max(rect.height - 160, 120),
    speed: 0.22 + Math.random() * 0.72,
    size: 1 + Math.random() * 2.4,
    drift: Math.random() * Math.PI * 2,
  }));
}

function drawFlightField(time = 0) {
  if (!canvas || !context || prefersReducedMotion.matches) return;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  context.clearRect(0, 0, width, height);

  context.beginPath();
  context.strokeStyle = "rgba(126, 231, 255, 0.18)";
  context.lineWidth = 1;

  for (let x = -80; x < width + 120; x += 36) {
    const y = height * 0.46 + Math.sin((x + time * 0.035) * 0.018) * 34;
    if (x === -80) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }
  context.stroke();

  particles.forEach((particle, index) => {
    particle.x += particle.speed;
    particle.y += Math.sin(time * 0.0015 + particle.drift) * 0.18;

    if (particle.x > width + 16) {
      particle.x = -16;
      particle.y = 90 + Math.random() * Math.max(height - 180, 120);
    }

    const alpha = 0.18 + (index % 5) * 0.055;
    context.fillStyle = `rgba(126, 231, 255, ${alpha})`;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    context.fill();
  });

  animationFrame = requestAnimationFrame(drawFlightField);
}

if (canvas && context && !prefersReducedMotion.matches) {
  resizeCanvas();
  animationFrame = requestAnimationFrame(drawFlightField);
  window.addEventListener("resize", resizeCanvas, { passive: true });
}

prefersReducedMotion.addEventListener("change", () => {
  if (prefersReducedMotion.matches) {
    cancelAnimationFrame(animationFrame);
    revealItems.forEach((item) => item.classList.add("is-visible"));
    setMetricValuesToFinal();
    telemetry?.classList.add("is-awake");
  } else {
    resizeCanvas();
    animationFrame = requestAnimationFrame(drawFlightField);
  }
});
