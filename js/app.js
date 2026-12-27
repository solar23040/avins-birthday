/* ==========================================================================
   Avin's 17th Birthday — AngularJS 1.x Application
   Features: Smooth animations, Redis-cached Gift Wishlist, Gaming Easter Eggs
   ========================================================================== */
(function () {
  'use strict';

  var app = angular.module('avinBirthdayApp', []);

  /* Scroll Reveal Directive using IntersectionObserver */
  app.directive('scrollReveal', function () {
    return {
      restrict: 'A',
      link: function (scope, element) {
        var el = element[0];
        el.classList.add('reveal');

        if (!('IntersectionObserver' in window)) {
          el.classList.add('is-visible');
          return;
        }

        var observer = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              el.classList.add('is-visible');
              observer.unobserve(el);
            }
          });
        }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });

        observer.observe(el);
      }
    };
  });

  /* Subtle 3D Tilt Card Directive */
  app.directive('tiltCard', function () {
    return {
      restrict: 'A',
      link: function (scope, element) {
        var el = element[0];
        el.classList.add('tilt-card');

        el.addEventListener('mousemove', function (e) {
          var rect = el.getBoundingClientRect();
          var x = (e.clientX - rect.left) / rect.width;
          var y = (e.clientY - rect.top) / rect.height;
          var rx = (0.5 - y) * 9;
          var ry = (x - 0.5) * 9;
          el.style.transform = 'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-4px)';
        });

        el.addEventListener('mouseleave', function () {
          el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
        });
      }
    };
  });

  /* Synthesized Retro/Modern Web Audio SFX (zero external audio files) */
  app.factory('SoundService', function () {
    var ctx = null;
    var muted = false;

    function getCtx() {
      if (muted) return null;
      if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume();
      }
      return ctx;
    }

    function playTone(freq, duration, type, volume, delay) {
      var audio = getCtx();
      if (!audio) return;
      var now = audio.currentTime + (delay || 0);
      var osc = audio.createOscillator();
      var gain = audio.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume || 0.09, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      isMuted: function () { return muted; },
      toggleMute: function () { muted = !muted; return muted; },
      playPop: function () { playTone(520, 0.14, 'sine', 0.07); playTone(780, 0.18, 'triangle', 0.06, 0.06); },
      playSuccess: function () {
        playTone(523.25, 0.16, 'triangle', 0.08, 0);
        playTone(659.25, 0.16, 'triangle', 0.08, 0.09);
        playTone(783.99, 0.24, 'triangle', 0.08, 0.18);
        playTone(1046.5, 0.36, 'sine', 0.09, 0.28);
      },
      playValorantAce: function () {
        playTone(220, 0.25, 'sawtooth', 0.05, 0);
        playTone(329.63, 0.3, 'sawtooth', 0.06, 0.1);
        playTone(440, 0.45, 'square', 0.05, 0.22);
      },
      playFortniteVictory: function () {
        playTone(392.0, 0.18, 'triangle', 0.08, 0);
        playTone(493.88, 0.18, 'triangle', 0.08, 0.12);
        playTone(587.33, 0.2, 'triangle', 0.09, 0.24);
        playTone(783.99, 0.55, 'sine', 0.1, 0.38);
      },
      playMinecraftXP: function () {
        playTone(740, 0.1, 'square', 0.04, 0);
        playTone(987, 0.12, 'square', 0.04, 0.07);
        playTone(1318, 0.2, 'square', 0.04, 0.14);
      }
    };
  });

  /* Gift & Stats Service — Vercel Redis API with seamless localStorage fallback */
  app.factory('GiftService', ['$http', '$q', function ($http, $q) {
    var STORAGE_KEY = 'avin_birthday_gifts_v1';
    var STATS_KEY = 'avin_birthday_stats_v1';

    var defaultGifts = [
      {
        id: 'seed-1',
        item: 'Valorant Points (VP) Bundle',
        category: 'Gaming',
        note: 'For that next clean skin & guaranteed ACE energy.',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        source: 'preset'
      },
      {
        id: 'seed-2',
        item: 'Fortnite V-Bucks + Battle Pass',
        category: 'Gaming',
        note: 'Next drop: Level 17 Victory Royale!',
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        source: 'preset'
      }
    ];

    function readLocal(key, fallback) {
      try {
        var raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    }

    function writeLocal(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) { /* ignore storage quota errors */ }
    }

    return {
      getGifts: function () {
        return $http.get('/api/gifts', { timeout: 4500 }).then(function (res) {
          var cacheHeader = res.headers('X-Cache') || (res.data && res.data.cache) || 'API';
          var backend = (res.data && res.data.backend) || 'redis';
          return {
            gifts: (res.data && res.data.gifts) || [],
            cacheStatus: cacheHeader,
            backend: backend
          };
        }).catch(function () {
          var local = readLocal(STORAGE_KEY, defaultGifts);
          return $q.resolve({
            gifts: local,
            cacheStatus: 'LOCAL',
            backend: 'localStorage'
          });
        });
      },

      addGift: function (payload) {
        return $http.post('/api/gifts', payload, { timeout: 4500 }).then(function (res) {
          return {
            gifts: (res.data && res.data.gifts) || [],
            cacheStatus: (res.data && res.data.cache) || 'UPDATED',
            backend: (res.data && res.data.backend) || 'redis'
          };
        }).catch(function () {
          var local = readLocal(STORAGE_KEY, defaultGifts);
          var entry = {
            id: 'local-' + Date.now(),
            item: payload.item,
            category: payload.category || 'Custom Wish',
            note: payload.note || '',
            createdAt: new Date().toISOString(),
            source: 'local'
          };
          local.unshift(entry);
          writeLocal(STORAGE_KEY, local);
          return $q.resolve({
            gifts: local,
            cacheStatus: 'LOCAL',
            backend: 'localStorage'
          });
        });
      },

      getStats: function () {
        return $http.get('/api/stats', { timeout: 4000 }).then(function (res) {
          return res.data;
        }).catch(function () {
          return $q.resolve(readLocal(STATS_KEY, { hypeCount: 17, eggsFound: 0, backend: 'localStorage' }));
        });
      },

      bumpHype: function () {
        return $http.post('/api/stats', { action: 'hype' }, { timeout: 4000 }).then(function (res) {
          return res.data;
        }).catch(function () {
          var st = readLocal(STATS_KEY, { hypeCount: 17, eggsFound: 0, backend: 'localStorage' });
          st.hypeCount = (st.hypeCount || 17) + 1;
          writeLocal(STATS_KEY, st);
          return $q.resolve(st);
        });
      },

      getPoll: function () {
        return $http.get('/api/poll', { timeout: 4500 }).then(function (res) {
          var cacheHeader = res.headers('X-Cache') || (res.data && res.data.cache) || 'API';
          return {
            votes: (res.data && res.data.votes) || { miya_kebab: 0, facing_east: 0 },
            total: (res.data && typeof res.data.total === 'number') ? res.data.total : 0,
            cacheStatus: cacheHeader,
            backend: (res.data && res.data.backend) || 'redis',
            userVote: readLocal('avin_birthday_poll_choice_v1', null)
          };
        }).catch(function () {
          var votes = readLocal('avin_birthday_poll_v1', { miya_kebab: 0, facing_east: 0 });
          var total = (votes.miya_kebab || 0) + (votes.facing_east || 0);
          return $q.resolve({
            votes: votes,
            total: total,
            cacheStatus: 'LOCAL',
            backend: 'localStorage',
            userVote: readLocal('avin_birthday_poll_choice_v1', null)
          });
        });
      },

      votePoll: function (option) {
        return $http.post('/api/poll', { option: option }, { timeout: 4500 }).then(function (res) {
          writeLocal('avin_birthday_poll_choice_v1', option);
          return {
            votes: (res.data && res.data.votes) || { miya_kebab: 0, facing_east: 0 },
            total: (res.data && typeof res.data.total === 'number') ? res.data.total : 0,
            cacheStatus: (res.data && res.data.cache) || 'UPDATED',
            backend: (res.data && res.data.backend) || 'redis',
            userVote: option
          };
        }).catch(function () {
          var votes = readLocal('avin_birthday_poll_v1', { miya_kebab: 0, facing_east: 0 });
          votes[option] = (votes[option] || 0) + 1;
          writeLocal('avin_birthday_poll_v1', votes);
          writeLocal('avin_birthday_poll_choice_v1', option);
          return $q.resolve({
            votes: votes,
            total: (votes.miya_kebab || 0) + (votes.facing_east || 0),
            cacheStatus: 'LOCAL',
            backend: 'localStorage',
            userVote: option
          });
        });
      }
    };
  }]);

  /* Main Controller */
  app.controller('BirthdayCtrl', [
    '$scope', '$timeout', '$window', 'GiftService', 'SoundService',
    function ($scope, $timeout, $window, GiftService, SoundService) {
      var vm = this;

      vm.name = 'Avin';
      vm.age = 17;
      vm.muted = SoundService.isMuted();
      vm.godMode = false;

      /* Typewriter Hero Subtitle */
      var phrases = [
        'Level 17 Unlocked — Happy Birthday, Avin!',
        'Next Drop: Fortnite Victory Royale',
        'Future Engineer Loading... Good Luck on the Exam!',
        'Valorant • Fortnite • Minecraft Legend'
      ];
      vm.typedText = '';
      var phraseIdx = 0;
      var charIdx = 0;
      var deleting = false;

      function runTypewriter() {
        var current = phrases[phraseIdx];
        if (!deleting) {
          vm.typedText = current.slice(0, ++charIdx);
          if (charIdx === current.length) {
            deleting = true;
            $timeout(runTypewriter, 2000);
            return;
          }
          $timeout(runTypewriter, 48);
        } else {
          vm.typedText = current.slice(0, --charIdx);
          if (charIdx === 0) {
            deleting = false;
            phraseIdx = (phraseIdx + 1) % phrases.length;
            $timeout(runTypewriter, 320);
            return;
          }
          $timeout(runTypewriter, 24);
        }
      }
      $timeout(runTypewriter, 400);

      /* Birthday Hype & Stats */
      vm.hypeCount = 17;
      vm.cacheStatus = 'LOADING';
      vm.backend = 'checking...';
      vm.loadingGifts = true;
      vm.submittingGift = false;
      vm.giftFeedback = '';

      /* Gift Suggestions */
      vm.giftPresets = [
        { item: 'Valorant Points (VP)', category: 'Valorant', icon: '🎯', desc: 'Upgrade that dream vandal skin' },
        { item: 'Fortnite V-Bucks', category: 'Fortnite', icon: '🪂', desc: 'Next drop, next Victory Royale' },
        { item: 'Minecraft Realm / Mods', category: 'Minecraft', icon: '⛏️', desc: 'Diamond tier survival server' },
        { item: 'Mechanical Keyboard', category: 'Engineer Gear', icon: '⌨️', desc: 'Crisp switches for coding & clutch' },
        { item: 'Exam Fuel Pack', category: 'Study Boost', icon: '⚡', desc: 'Snacks & coffee for late-night prep' },
        { item: 'Mystery Birthday Box', category: 'Surprise', icon: '🎁', desc: 'Zero spoilers until unwrapped' }
      ];

      vm.selectedPreset = null;
      vm.newGift = { item: '', category: 'Custom Wish', note: '' };
      vm.gifts = [];

      /* Engineering Exam Prep Buffs */
      vm.examStats = [
        { label: 'Focus & Determination', value: 94, color: 'from-cyan-400 to-blue-500' },
        { label: 'Engineering Brainpower', value: 91, color: 'from-purple-400 to-pink-500' },
        { label: 'Fortnite Clutch Factor', value: 99, color: 'from-yellow-400 to-orange-500' },
        { label: 'Birthday Hype Level', value: 100, color: 'from-emerald-400 to-cyan-400' }
      ];

      /* Easter Egg Tracking */
      vm.eggsUnlocked = {};
      vm.totalEggs = 6;
      vm.eggCount = function () {
        return Object.keys(vm.eggsUnlocked).length;
      };
      vm.badgeTaps = 0;

      /* Active Overlays */
      vm.activeBanner = null; // 'valorant' | 'fortnite' | 'engineer' | 'godmode'
      vm.mcToast = null;
      vm.toast = null;
      vm.showTerminal = false;
      vm.terminalLines = [];

      /* Helpers */
      function markEgg(id, label) {
        if (!vm.eggsUnlocked[id]) {
          vm.eggsUnlocked[id] = label;
        }
      }

      var toastTimer;
      function showToast(msg) {
        vm.toast = msg;
        if (toastTimer) $timeout.cancel(toastTimer);
        toastTimer = $timeout(function () { vm.toast = null; }, 3400);
      }

      var bannerTimer;
      function showBanner(type, duration) {
        vm.activeBanner = type;
        if (bannerTimer) $timeout.cancel(bannerTimer);
        if (duration) {
          bannerTimer = $timeout(function () { vm.activeBanner = null; }, duration);
        }
      }

      vm.closeBanner = function () {
        vm.activeBanner = null;
      };

      vm.toggleMute = function () {
        vm.muted = SoundService.toggleMute();
        showToast(vm.muted ? 'Sound effects muted' : 'Sound effects ON');
      };

      /* Celebrate Button */
      vm.celebrate = function () {
        SoundService.playSuccess();
        if (window.AvinFX) {
          window.AvinFX.burstSides();
          window.AvinFX.launchConfetti({ count: 90 });
        }
        GiftService.bumpHype().then(function (data) {
          if (data && typeof data.hypeCount === 'number') {
            vm.hypeCount = data.hypeCount;
          }
        });
        showToast('🎉 +1 Birthday Hype for Avin!');
      };

      /* Gift Selection & Submit */
      vm.pickPreset = function (preset) {
        SoundService.playPop();
        vm.selectedPreset = preset;
        vm.newGift.item = preset.item;
        vm.newGift.category = preset.category;
      };

      vm.submitGift = function () {
        var item = (vm.newGift.item || '').trim();
        if (!item) {
          showToast('Pick a gift or type what you want first!');
          return;
        }
        vm.submittingGift = true;
        vm.giftFeedback = '';

        GiftService.addGift({
          item: item,
          category: vm.newGift.category || 'Custom Wish',
          note: (vm.newGift.note || '').trim()
        }).then(function (res) {
          vm.gifts = res.gifts;
          vm.cacheStatus = res.cacheStatus;
          vm.backend = res.backend;
          vm.newGift = { item: '', category: 'Custom Wish', note: '' };
          vm.selectedPreset = null;
          vm.submittingGift = false;
          vm.giftFeedback = 'Wish locked in! ' + (res.backend === 'redis' ? 'Cached with Redis.' : 'Saved locally (ready for Redis on Vercel).');
          SoundService.playSuccess();
          if (window.AvinFX) {
            window.AvinFX.launchConfetti({ count: 80, colors: ['#22d3ee', '#a855f7', '#facc15', '#ffffff'] });
          }
          $timeout(function () { vm.giftFeedback = ''; }, 4500);
        });
      };

      vm.refreshGifts = function () {
        vm.loadingGifts = true;
        GiftService.getGifts().then(function (res) {
          vm.gifts = res.gifts;
          vm.cacheStatus = res.cacheStatus;
          vm.backend = res.backend;
          vm.loadingGifts = false;
          showToast('Wishlist refreshed (' + res.cacheStatus + ')');
        });
      };

      /* Easter Egg Triggers */
      vm.triggerValorant = function () {
        markEgg('valorant', 'Valorant ACE');
        SoundService.playValorantAce();
        showBanner('valorant', 3200);
        if (window.AvinFX) {
          window.AvinFX.launchConfetti({ count: 95, colors: ['#ff4655', '#ece8e1', '#111827', '#22d3ee'] });
        }
      };

      vm.triggerFortnite = function () {
        markEgg('fortnite', 'Fortnite Victory Royale');
        SoundService.playFortniteVictory();
        showBanner('fortnite', 3600);
        if (window.AvinFX) {
          window.AvinFX.burstSides(['#facc15', '#38bdf8', '#2563eb', '#ffffff']);
        }
      };

      var mcTimer;
      vm.triggerMinecraft = function () {
        markEgg('minecraft', 'Minecraft Achievement');
        SoundService.playMinecraftXP();
        vm.mcToast = {
          title: 'Advancement Made!',
          desc: 'Level 17 Unlocked! Diamond Engineer'
        };
        if (window.AvinFX) {
          window.AvinFX.launchConfetti({
            count: 75,
            pixel: true,
            colors: ['#22c55e', '#38bdf8', '#facc15', '#84cc16', '#78350f']
          });
        }
        if (mcTimer) $timeout.cancel(mcTimer);
        mcTimer = $timeout(function () { vm.mcToast = null; }, 4200);
      };

      vm.tapLevelBadge = function () {
        vm.badgeTaps++;
        SoundService.playPop();
        if (window.AvinFX) {
          window.AvinFX.launchConfetti({ count: 22 });
        }
        if (vm.badgeTaps >= 5) {
          vm.badgeTaps = 0;
          markEgg('engineer', 'Engineer Exam Buff');
          SoundService.playSuccess();
          showBanner('engineer', 4000);
          if (window.AvinFX) {
            window.AvinFX.burstSides(['#22d3ee', '#a855f7', '#10b981', '#facc15']);
          }
        } else {
          var left = 5 - vm.badgeTaps;
          showToast('Tap ' + left + ' more time' + (left === 1 ? '' : 's') + ' for a secret buff...');
        }
      };

      vm.triggerGodMode = function () {
        markEgg('godmode', 'Konami God Mode');
        vm.godMode = true;
        document.body.classList.add('god-mode');
        SoundService.playFortniteVictory();
        showBanner('godmode', 4200);
        if (window.AvinFX) {
          window.AvinFX.burstSides(['#facc15', '#f97316', '#fef08a', '#ffffff']);
          window.AvinFX.launchConfetti({ count: 160, colors: ['#facc15', '#f97316', '#a855f7', '#ffffff'] });
        }
      };

      vm.openTerminal = function () {
        markEgg('terminal', 'Avin Secret Terminal');
        SoundService.playPop();
        vm.showTerminal = true;
        vm.terminalLines = [
          '> Initializing Avin_Birthday_OS v17.0...',
          '> User: Avin | Age: 17 | Status: LEGEND',
          '> Next Drop: Fortnite — Victory Royale Queued',
          '> Games Loaded: [Valorant, Fortnite, Minecraft]',
          '> Exam Prep: Future Engineer Mode [ON]',
          '> Cache Engine: ' + vm.backend + ' (' + vm.cacheStatus + ')',
          '> Easter Eggs Found: ' + vm.eggCount() + ' / ' + vm.totalEggs,
          '> Verdict: Wishing you an unbeatable 17th year & exam success!'
        ];
      };

      vm.closeTerminal = function () {
        vm.showTerminal = false;
      };

      /* Global Keyboard Easter Egg Listener (Konami + secret words) */
      var konamiSeq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
      var konamiIdx = 0;
      var typedBuffer = '';

      function handleKeyDown(e) {
        // Skip shortcuts while typing in form inputs
        var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

        var key = e.key;
        var expected = konamiSeq[konamiIdx];
        if (key === expected || key.toLowerCase() === expected.toLowerCase()) {
          konamiIdx++;
          if (konamiIdx === konamiSeq.length) {
            konamiIdx = 0;
            $scope.$applyAsync(function () { vm.triggerGodMode(); });
          }
        } else {
          konamiIdx = (key === 'ArrowUp') ? 1 : 0;
        }

        if (key.length === 1 && /[a-zA-Z]/.test(key)) {
          typedBuffer = (typedBuffer + key.toLowerCase()).slice(-12);
          $scope.$applyAsync(function () {
            if (typedBuffer.endsWith('valorant') || typedBuffer.endsWith('ace') || typedBuffer.endsWith('clutch')) {
              vm.triggerValorant();
              typedBuffer = '';
            } else if (typedBuffer.endsWith('fortnite') || typedBuffer.endsWith('gg')) {
              vm.triggerFortnite();
              typedBuffer = '';
            } else if (typedBuffer.endsWith('minecraft') || typedBuffer.endsWith('creeper')) {
              vm.triggerMinecraft();
              typedBuffer = '';
            } else if (typedBuffer.endsWith('avin')) {
              vm.openTerminal();
              typedBuffer = '';
            }
          });
        }
      }

      $window.addEventListener('keydown', handleKeyDown);
      $scope.$on('$destroy', function () {
        $window.removeEventListener('keydown', handleKeyDown);
      });

      /* Restaurant Poll: Miya Kebab vs Facing East */
      vm.pollOptions = [
        {
          id: 'miya_kebab',
          name: 'Miya Kebab',
          icon: '🍢',
          tagline: 'Smoky kebabs, rolls & classic feast vibes',
          barColor: 'from-amber-400 to-orange-500'
        },
        {
          id: 'facing_east',
          name: 'Facing East',
          icon: '🍜',
          tagline: 'Pan-Asian plates, noodles & chill birthday dinner',
          barColor: 'from-cyan-400 to-purple-500'
        }
      ];
      vm.pollVotes = { miya_kebab: 0, facing_east: 0 };
      vm.pollTotal = 0;
      vm.pollCache = 'LOADING';
      vm.pollBackend = 'checking...';
      vm.userVote = null;
      vm.voting = false;

      vm.pollPercent = function (id) {
        if (!vm.pollTotal) return 0;
        return Math.round(((vm.pollVotes[id] || 0) / vm.pollTotal) * 100);
      };

      vm.pollIsLeading = function (id) {
        if (!vm.pollTotal) return false;
        var other = id === 'miya_kebab' ? 'facing_east' : 'miya_kebab';
        return (vm.pollVotes[id] || 0) > (vm.pollVotes[other] || 0);
      };

      vm.voteRestaurant = function (option) {
        if (vm.voting) return;
        if (vm.userVote) {
          showToast('You already voted for ' + (vm.userVote === 'miya_kebab' ? 'Miya Kebab' : 'Facing East') + '!');
          return;
        }
        vm.voting = true;
        SoundService.playPop();

        GiftService.votePoll(option.id).then(function (res) {
          vm.pollVotes = res.votes;
          vm.pollTotal = res.total;
          vm.pollCache = res.cacheStatus;
          vm.pollBackend = res.backend;
          vm.userVote = res.userVote;
          vm.voting = false;
          SoundService.playSuccess();
          if (window.AvinFX) {
            window.AvinFX.launchConfetti({ count: 70, colors: ['#facc15', '#f97316', '#22d3ee', '#a855f7'] });
          }
          showToast('🍽️ Vote locked in for ' + option.name + '!');
        });
      };

      vm.refreshPoll = function () {
        GiftService.getPoll().then(function (res) {
          vm.pollVotes = res.votes;
          vm.pollTotal = res.total;
          vm.pollCache = res.cacheStatus;
          vm.pollBackend = res.backend;
          vm.userVote = res.userVote;
          showToast('Poll refreshed (' + res.cacheStatus + ')');
        });
      };

      /* Initial Load */
      GiftService.getGifts().then(function (res) {
        vm.gifts = res.gifts;
        vm.cacheStatus = res.cacheStatus;
        vm.backend = res.backend;
        vm.loadingGifts = false;
      });

      GiftService.getStats().then(function (data) {
        if (data && typeof data.hypeCount === 'number') {
          vm.hypeCount = data.hypeCount;
        }
      });

      GiftService.getPoll().then(function (res) {
        vm.pollVotes = res.votes;
        vm.pollTotal = res.total;
        vm.pollCache = res.cacheStatus;
        vm.pollBackend = res.backend;
        vm.userVote = res.userVote;
      });

      /* Welcome confetti burst after load */
      $timeout(function () {
        if (window.AvinFX) {
          window.AvinFX.burstSides();
        }
      }, 650);
    }
  ]);
})();
