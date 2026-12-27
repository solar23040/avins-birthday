/* ==========================================================================
   Lightweight 60fps Particle & Confetti Canvas Engine
   ========================================================================== */
(function (window) {
  'use strict';

  var confettiCanvas, confettiCtx;
  var confettiPieces = [];
  var confettiRunning = false;

  function resizeCanvas(canvas) {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  /* Ambient floating star / XP particles */
  function initParticles() {
    var canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var particles = [];
    var count = Math.min(60, Math.floor(window.innerWidth / 22));

    resizeCanvas(canvas);
    window.addEventListener('resize', function () {
      resizeCanvas(canvas);
      resizeCanvas(confettiCanvas);
    });

    var colors = ['#22d3ee', '#a855f7', '#ec4899', '#facc15', '#34d399'];

    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 2.2 + 0.8,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -Math.random() * 0.45 - 0.12,
        alpha: Math.random() * 0.5 + 0.2,
        color: colors[i % colors.length]
      });
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.y < -10) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
        }
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }

  /* Burst confetti cannon */
  function launchConfetti(options) {
    if (!confettiCanvas) {
      confettiCanvas = document.getElementById('confetti-canvas');
      if (!confettiCanvas) return;
      confettiCtx = confettiCanvas.getContext('2d');
      resizeCanvas(confettiCanvas);
    }

    options = options || {};
    var count = options.count || 110;
    var originX = options.originX !== undefined ? options.originX : confettiCanvas.width * 0.5;
    var originY = options.originY !== undefined ? options.originY : confettiCanvas.height * 0.42;
    var palette = options.colors || ['#22d3ee', '#a855f7', '#ec4899', '#facc15', '#10b981', '#ffffff'];
    var shapes = options.pixel ? ['square'] : ['rect', 'circle', 'square'];

    for (var i = 0; i < count; i++) {
      var angle = (Math.random() * Math.PI * 2);
      var speed = Math.random() * 11 + 5;
      confettiPieces.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (Math.random() * 6 + 3),
        size: options.pixel ? (Math.random() * 6 + 6) : (Math.random() * 8 + 4),
        color: palette[Math.floor(Math.random() * palette.length)],
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        rotation: Math.random() * 360,
        vr: (Math.random() - 0.5) * 14,
        gravity: 0.24,
        drag: 0.985,
        life: 1,
        decay: Math.random() * 0.008 + 0.006
      });
    }

    if (!confettiRunning) {
      confettiRunning = true;
      requestAnimationFrame(tickConfetti);
    }
  }

  function tickConfetti() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    for (var i = confettiPieces.length - 1; i >= 0; i--) {
      var c = confettiPieces[i];
      c.vx *= c.drag;
      c.vy = c.vy * c.drag + c.gravity;
      c.x += c.vx;
      c.y += c.vy;
      c.rotation += c.vr;
      c.life -= c.decay;

      if (c.life <= 0 || c.y > confettiCanvas.height + 40) {
        confettiPieces.splice(i, 1);
        continue;
      }

      confettiCtx.save();
      confettiCtx.translate(c.x, c.y);
      confettiCtx.rotate((c.rotation * Math.PI) / 180);
      confettiCtx.globalAlpha = Math.max(0, c.life);
      confettiCtx.fillStyle = c.color;

      if (c.shape === 'circle') {
        confettiCtx.beginPath();
        confettiCtx.arc(0, 0, c.size * 0.5, 0, Math.PI * 2);
        confettiCtx.fill();
      } else if (c.shape === 'square') {
        confettiCtx.fillRect(-c.size * 0.5, -c.size * 0.5, c.size, c.size);
      } else {
        confettiCtx.fillRect(-c.size * 0.65, -c.size * 0.35, c.size * 1.3, c.size * 0.7);
      }

      confettiCtx.restore();
    }

    if (confettiPieces.length > 0) {
      requestAnimationFrame(tickConfetti);
    } else {
      confettiRunning = false;
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  window.AvinFX = {
    initParticles: initParticles,
    launchConfetti: launchConfetti,
    burstSides: function (colors) {
      var w = window.innerWidth;
      var h = window.innerHeight;
      launchConfetti({ count: 75, originX: w * 0.12, originY: h * 0.6, colors: colors });
      launchConfetti({ count: 75, originX: w * 0.88, originY: h * 0.6, colors: colors });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initParticles);
  } else {
    initParticles();
  }
})(window);
