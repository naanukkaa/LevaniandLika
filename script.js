if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

(function () {
  'use strict';

  var langToggle    = document.getElementById('lang-toggle');
  var langSwitch    = document.getElementById('lang-switch');
  var loadingScreen = document.getElementById('loading-screen');
  var introOverlay  = document.getElementById('intro-overlay');
  var introClick    = document.getElementById('intro-click');
  var introPoster   = document.getElementById('intro-poster');
  var video1        = document.getElementById('video-1');
  var video2        = document.getElementById('video-2');
  var bgMusic       = document.getElementById('bg-music');
  var musicToggle   = document.getElementById('music-toggle');
  var musicSwitch   = document.getElementById('music-switch');
  var petalsLayer   = document.getElementById('petals-layer');

  // Kick off audio buffering immediately — mobile often ignores preload="auto"
  if (bgMusic) bgMusic.load();

  // ===== Language System =====

  var publishedWishes = [];

  function setLanguage(lang) {
    document.querySelectorAll('[data-ka], [data-en]').forEach(function (el) {
      el.textContent = lang === 'en'
        ? (el.dataset.en || el.dataset.ka)
        : (el.dataset.ka || el.dataset.en);
    });
    document.documentElement.lang = lang === 'en' ? 'en' : 'ka';
    document.body.classList.toggle('lang-en', lang === 'en');
    localStorage.setItem('lang', lang);
    if (langSwitch) {
      langSwitch.classList.toggle('lang-en', lang === 'en');
      langSwitch.setAttribute('aria-checked', lang === 'en' ? 'true' : 'false');
    }
    if (publishedWishes.length > 0) {
      renderWishesWall();
    }
  }

  if (langSwitch) {
    langSwitch.addEventListener('click', function () {
      var current = localStorage.getItem('lang') || 'ka';
      setLanguage(current === 'ka' ? 'en' : 'ka');
    });

    langSwitch.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        var current = localStorage.getItem('lang') || 'ka';
        setLanguage(current === 'ka' ? 'en' : 'ka');
      }
    });
  }

  // ===== Loading Screen =====

  function hideLoader() {
    if (!loadingScreen) return;
    loadingScreen.classList.add('fade-out');
    setTimeout(function () { loadingScreen.classList.add('gone'); }, 700);
  }

  function setupLoader() {
    if (introPoster && introPoster.complete) {
      hideLoader();
    } else if (introPoster) {
      introPoster.addEventListener('load', hideLoader, { once: true });
      introPoster.addEventListener('error', setupVideoFallback, { once: true });
    } else {
      setupVideoFallback();
    }
  }

  function setupVideoFallback() {
    if (video1 && video1.readyState >= 2) {
      hideLoader();
    } else if (video1) {
      video1.addEventListener('loadeddata', hideLoader, { once: true });
    }
    setTimeout(hideLoader, 4000);
  }

  setupLoader();

  // ===== Intro Sequence & Hero Video Loop =====

  var hvFwd = document.getElementById('hv-fwd');
  var finaleVideo = document.querySelector('.finale-video-wrap video');

  if (hvFwd) {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        hvFwd.pause();
      } else if (hvFwd.classList.contains('show')) {
        hvFwd.play();
      }
    });
  }

  function revealSite() {
    var heroCenter = document.querySelector('.hero-center');
    if (heroCenter) heroCenter.classList.add('revealed');
    if (hvFwd) {
      hvFwd.style.transition = 'opacity 1s ease';
      hvFwd.play().then(function () {
        hvFwd.classList.add('show');
      }).catch(function () {});
      setTimeout(function () { hvFwd.style.transition = ''; }, 1200);
    }
    if (bgMusic && bgMusic.paused && musicSwitch && musicSwitch.classList.contains('playing')) {
      bgMusic.play().catch(function () {});
    }
    if (finaleVideo) finaleVideo.play().catch(function () {});
    if (introOverlay) {
      introOverlay.classList.add('fade-out');
      setTimeout(function () {
        introOverlay.classList.add('gone');
        document.body.classList.remove('no-scroll');
        document.body.classList.add('scrollbar-ready');
        if (langToggle) langToggle.classList.add('visible');
        if (musicToggle) musicToggle.classList.add('visible');
        if (petalsLayer) petalsLayer.classList.add('visible');
        startSnow();
      }, 500);
    }
  }

  function playVideo2() {
    if (video1) video1.classList.remove('active');
    if (video2) {
      video2.classList.add('active');
      video2.play();
      video2.addEventListener('ended', revealSite, { once: true });
    } else {
      revealSite();
    }
  }

  function playVideo1() {
    if (bgMusic) {
      bgMusic.muted = false;
      bgMusic.volume = 0.2;
      bgMusic.play().then(function () {
        if (musicSwitch) {
          musicSwitch.classList.add('playing');
          musicSwitch.setAttribute('aria-checked', 'true');
        }
      }).catch(function () {});
    }
    if (introOverlay) introOverlay.style.cursor = 'default';
    if (introClick) {
      introClick.style.animation = 'none';
      introClick.style.opacity = '1';
      introClick.style.pointerEvents = 'none';
      requestAnimationFrame(function () {
        introClick.style.opacity = '0';
      });
    }
    if (introPoster) introPoster.classList.add('hidden');
    if (video2) video2.load();
    if (video1) {
      video1.play();
      video1.addEventListener('ended', playVideo2, { once: true });
    } else {
      revealSite();
    }
  }

  if (introOverlay) {
    introOverlay.addEventListener('click', playVideo1, { once: true });
    introOverlay.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playVideo1(); }
    }, { once: true });
  }

  // ===== Music Toggle =====

  if (bgMusic && musicSwitch) {
    function toggleMusic() {
      if (musicSwitch.classList.contains('playing')) {
        bgMusic.pause();
        musicSwitch.classList.remove('playing');
        musicSwitch.setAttribute('aria-checked', 'false');
      } else {
        bgMusic.play().then(function () {
          bgMusic.volume = 0.2;
        }).catch(function () {});
        musicSwitch.classList.add('playing');
        musicSwitch.setAttribute('aria-checked', 'true');
      }
    }

    musicSwitch.addEventListener('click', toggleMusic);
    musicSwitch.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleMusic(); }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        bgMusic.pause();
      } else if (musicSwitch.classList.contains('playing')) {
        bgMusic.play().then(function () {
          bgMusic.volume = 0.2;
        }).catch(function () {});
      }
    });
  }

  // Initialize language
  setLanguage(localStorage.getItem('lang') || 'ka');

  // ===== Supabase Client Setup (Publishable Key Only) =====

  var SUPABASE_URL = 'https://auynxgqslnlysvdtfnut.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_leOz7tFZvnG6x0_0TexlXg_ZCDF_pIn';

  var supabaseClient = (window.supabase && typeof window.supabase.createClient === 'function')
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      })
    : null;

  // ===== Helpers =====

  function georgianOrdinal(num) {
    if (num === 1) return '1-ლი';
    if (num >= 2 && num <= 20) return 'მე-' + num;
    return num + '-ე';
  }

  function formatGeorgianDate(isoString) {
    if (!isoString) return '';
    var months = [
      'იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი',
      'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'
    ];
    var d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    return d.getDate() + ' ' + months[d.getMonth()] + ', ' + d.getFullYear();
  }

  function setButtonLoading(btn, isLoading, defaultLabel, loadingLabel) {
    if (!btn) return;
    btn.disabled = isLoading;
    btn.classList.toggle('is-loading', isLoading);
    var textEl = btn.querySelector('.estate-btn__text');
    if (textEl) {
      textEl.textContent = isLoading ? loadingLabel : defaultLabel;
    }
  }

  function clearFieldError(inputEl, errorEl) {
    if (inputEl) inputEl.classList.remove('is-invalid');
    if (errorEl) errorEl.textContent = '';
  }

  function setFieldError(inputEl, errorEl, msg) {
    if (inputEl) inputEl.classList.add('is-invalid');
    if (errorEl) errorEl.textContent = msg;
  }

  // ===== RSVP — დაადასტურეთ დასწრება =====

  var rsvpForm           = document.getElementById('rsvp-form');
  var rsvpNameInput      = document.getElementById('rsvp-name');
  var rsvpSurnameInput   = document.getElementById('rsvp-surname');
  var rsvpCountSelect    = document.getElementById('rsvp-count');
  var rsvpDecBtn         = document.getElementById('rsvp-dec');
  var rsvpIncBtn         = document.getElementById('rsvp-inc');
  var rsvpMessageInput   = document.getElementById('rsvp-message');
  var guestsContainer    = document.getElementById('additional-guests-container');
  var rsvpSubmitBtn      = document.getElementById('rsvp-submit');
  var rsvpStatus         = document.getElementById('rsvp-status');
  var rsvpThankyou       = document.getElementById('rsvp-thankyou');
  var rsvpSuccessMsg     = document.getElementById('rsvp-success-msg');
  var rsvpSuccessDetail  = document.getElementById('rsvp-success-detail');

  var rsvpNameError      = document.getElementById('rsvp-name-error');
  var rsvpSurnameError   = document.getElementById('rsvp-surname-error');
  var rsvpCountError     = document.getElementById('rsvp-count-error');

  var additionalGuestsState = [];
  var isSubmittingRsvp = false;
  var rsvpSubmitted = false;

  function syncStepperButtons(count) {
    if (rsvpDecBtn) rsvpDecBtn.disabled = count <= 1;
    if (rsvpIncBtn) rsvpIncBtn.disabled = count >= 10;
  }

  function renderAdditionalGuests(attendeeCount) {
    if (!guestsContainer) return;
    var extraCount = Math.max(0, attendeeCount - 1);
    syncStepperButtons(attendeeCount);

    while (additionalGuestsState.length < extraCount) {
      additionalGuestsState.push({ first_name: '', last_name: '' });
    }

    guestsContainer.innerHTML = '';

    if (extraCount === 0) {
      guestsContainer.hidden = true;
      return;
    }

    guestsContainer.hidden = false;

    for (var i = 0; i < extraCount; i++) {
      (function (idx) {
        var guestNumber = idx + 2;
        var ordinalLabel = georgianOrdinal(guestNumber) + ' სტუმარი';

        var card = document.createElement('div');
        card.className = 'guest-subcard';

        var heading = document.createElement('div');
        heading.className = 'guest-subcard__title';
        heading.textContent = ordinalLabel;
        card.appendChild(heading);

        var row = document.createElement('div');
        row.className = 'estate-row';

        // Guest First Name
        var firstField = document.createElement('div');
        firstField.className = 'estate-field';

        var firstLabel = document.createElement('label');
        firstLabel.className = 'estate-label';
        firstLabel.setAttribute('for', 'guest-first-' + idx);
        firstLabel.textContent = 'სახელი ';
        var firstReq = document.createElement('span');
        firstReq.className = 'estate-req';
        firstReq.textContent = '*';
        firstLabel.appendChild(firstReq);

        var firstInput = document.createElement('input');
        firstInput.className = 'estate-input';
        firstInput.type = 'text';
        firstInput.id = 'guest-first-' + idx;
        firstInput.maxLength = 100;
        firstInput.required = true;
        firstInput.placeholder = 'სახელი';
        firstInput.value = additionalGuestsState[idx].first_name;

        var firstErr = document.createElement('p');
        firstErr.className = 'estate-field-error';
        firstErr.id = 'guest-first-error-' + idx;
        firstErr.setAttribute('role', 'alert');

        firstInput.addEventListener('input', function () {
          additionalGuestsState[idx].first_name = firstInput.value;
          clearFieldError(firstInput, firstErr);
        });

        firstField.appendChild(firstLabel);
        firstField.appendChild(firstInput);
        firstField.appendChild(firstErr);

        // Guest Last Name
        var lastField = document.createElement('div');
        lastField.className = 'estate-field';

        var lastLabel = document.createElement('label');
        lastLabel.className = 'estate-label';
        lastLabel.setAttribute('for', 'guest-last-' + idx);
        lastLabel.textContent = 'გვარი ';
        var lastReq = document.createElement('span');
        lastReq.className = 'estate-req';
        lastReq.textContent = '*';
        lastLabel.appendChild(lastReq);

        var lastInput = document.createElement('input');
        lastInput.className = 'estate-input';
        lastInput.type = 'text';
        lastInput.id = 'guest-last-' + idx;
        lastInput.maxLength = 100;
        lastInput.required = true;
        lastInput.placeholder = 'გვარი';
        lastInput.value = additionalGuestsState[idx].last_name;

        var lastErr = document.createElement('p');
        lastErr.className = 'estate-field-error';
        lastErr.id = 'guest-last-error-' + idx;
        lastErr.setAttribute('role', 'alert');

        lastInput.addEventListener('input', function () {
          additionalGuestsState[idx].last_name = lastInput.value;
          clearFieldError(lastInput, lastErr);
        });

        lastField.appendChild(lastLabel);
        lastField.appendChild(lastInput);
        lastField.appendChild(lastErr);

        row.appendChild(firstField);
        row.appendChild(lastField);
        card.appendChild(row);
        guestsContainer.appendChild(card);
      })(i);
    }
  }

  if (rsvpCountSelect) {
    renderAdditionalGuests(parseInt(rsvpCountSelect.value, 10) || 1);

    rsvpCountSelect.addEventListener('change', function () {
      var val = parseInt(rsvpCountSelect.value, 10) || 1;
      clearFieldError(rsvpCountSelect, rsvpCountError);
      renderAdditionalGuests(val);
    });
  }

  if (rsvpDecBtn && rsvpCountSelect) {
    rsvpDecBtn.addEventListener('click', function () {
      var current = parseInt(rsvpCountSelect.value, 10) || 1;
      if (current > 1) {
        rsvpCountSelect.value = String(current - 1);
        renderAdditionalGuests(current - 1);
      }
    });
  }

  if (rsvpIncBtn && rsvpCountSelect) {
    rsvpIncBtn.addEventListener('click', function () {
      var current = parseInt(rsvpCountSelect.value, 10) || 1;
      if (current < 10) {
        rsvpCountSelect.value = String(current + 1);
        renderAdditionalGuests(current + 1);
      }
    });
  }

  if (rsvpNameInput) {
    rsvpNameInput.addEventListener('input', function () {
      clearFieldError(rsvpNameInput, rsvpNameError);
    });
  }

  if (rsvpSurnameInput) {
    rsvpSurnameInput.addEventListener('input', function () {
      clearFieldError(rsvpSurnameInput, rsvpSurnameError);
    });
  }

  if (rsvpForm) {
    rsvpForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      if (isSubmittingRsvp || rsvpSubmitted) return;

      rsvpStatus.textContent = '';
      rsvpStatus.className = 'estate-status';

      var firstName = rsvpNameInput ? rsvpNameInput.value.trim() : '';
      var lastName = rsvpSurnameInput ? rsvpSurnameInput.value.trim() : '';
      var attendeeCount = rsvpCountSelect ? parseInt(rsvpCountSelect.value, 10) : 1;
      var message = rsvpMessageInput ? rsvpMessageInput.value.trim() : '';

      var isValid = true;
      var firstInvalidEl = null;

      if (!firstName) {
        setFieldError(rsvpNameInput, rsvpNameError, 'გთხოვთ, შეიყვანოთ თქვენი სახელი.');
        isValid = false;
        firstInvalidEl = firstInvalidEl || rsvpNameInput;
      }

      if (!lastName) {
        setFieldError(rsvpSurnameInput, rsvpSurnameError, 'გთხოვთ, შეიყვანოთ თქვენი გვარი.');
        isValid = false;
        firstInvalidEl = firstInvalidEl || rsvpSurnameInput;
      }

      if (!attendeeCount || attendeeCount < 1 || attendeeCount > 20) {
        setFieldError(rsvpCountSelect, rsvpCountError, 'გთხოვთ, აირჩიოთ სტუმრების რაოდენობა.');
        isValid = false;
        firstInvalidEl = firstInvalidEl || rsvpCountSelect;
      }

      var extraCount = Math.max(0, attendeeCount - 1);
      var guestsPayload = [];

      for (var i = 0; i < extraCount; i++) {
        var gFirstInput = document.getElementById('guest-first-' + i);
        var gLastInput  = document.getElementById('guest-last-' + i);
        var gFirstErr   = document.getElementById('guest-first-error-' + i);
        var gLastErr    = document.getElementById('guest-last-error-' + i);

        var gFirst = gFirstInput ? gFirstInput.value.trim() : '';
        var gLast  = gLastInput  ? gLastInput.value.trim()  : '';
        var ordinal = georgianOrdinal(i + 2);

        if (!gFirst) {
          setFieldError(gFirstInput, gFirstErr, 'გთხოვთ, შეიყვანოთ ' + ordinal + ' სტუმრის სახელი.');
          isValid = false;
          firstInvalidEl = firstInvalidEl || gFirstInput;
        }

        if (!gLast) {
          setFieldError(gLastInput, gLastErr, 'გთხოვთ, შეიყვანოთ ' + ordinal + ' სტუმრის გვარი.');
          isValid = false;
          firstInvalidEl = firstInvalidEl || gLastInput;
        }

        guestsPayload.push({
          first_name: gFirst,
          last_name: gLast
        });
      }

      if (!isValid) {
        rsvpStatus.textContent = 'გთხოვთ, შეავსოთ ყველა სავალდებულო ველი.';
        rsvpStatus.classList.add('is-error');
        if (firstInvalidEl) firstInvalidEl.focus();
        return;
      }

      if (!supabaseClient) {
        rsvpStatus.textContent = 'კავშირის შეცდომა. გთხოვთ, განაახლოთ გვერდი.';
        rsvpStatus.classList.add('is-error');
        return;
      }

      isSubmittingRsvp = true;
      setButtonLoading(rsvpSubmitBtn, true, 'დასწრების დადასტურება', 'იგზავნება...');

      try {
        var rpcResult = await supabaseClient.rpc('submit_rsvp', {
          p_first_name: firstName,
          p_last_name: lastName,
          p_attendee_count: attendeeCount,
          p_message: message || null,
          p_guests: guestsPayload
        });

        if (rpcResult.error) throw rpcResult.error;

        rsvpSubmitted = true;
        rsvpForm.hidden = true;
        rsvpForm.style.display = 'none';

        if (rsvpSuccessMsg) {
          rsvpSuccessMsg.textContent = 'მადლობა, ' + firstName + '! თქვენი დასწრება წარმატებით დადასტურდა.';
        }
        if (rsvpSuccessDetail) {
          rsvpSuccessDetail.textContent = 'დადასტურებული სტუმრების რაოდენობა: ' + attendeeCount;
        }

        if (rsvpThankyou) {
          rsvpThankyou.hidden = false;
          rsvpThankyou.setAttribute('aria-hidden', 'false');
          requestAnimationFrame(function () {
            rsvpThankyou.classList.add('visible');
          });
        }
      } catch (err) {
        rsvpStatus.textContent = 'დაფიქსირდა შეცდომა. გთხოვთ, კიდევ ერთხელ სცადოთ.';
        rsvpStatus.classList.add('is-error');
        setButtonLoading(rsvpSubmitBtn, false, 'დასწრების დადასტურება', 'იგზავნება...');
      } finally {
        isSubmittingRsvp = false;
      }
    });
  }

  // ===== Wedding Wishes — სურვილები (String Lights Wall + Modal) =====

  var wishesForm        = document.getElementById('wishes-form');
  var wishNameInput     = document.getElementById('wish-name');
  var wishMessageInput  = document.getElementById('wish-message');
  var wishNameError     = document.getElementById('wish-name-error');
  var wishMessageError  = document.getElementById('wish-message-error');
  var wishCharCount     = document.getElementById('wish-char-count');
  var wishSubmitBtn     = document.getElementById('wish-submit');
  var wishStatus        = document.getElementById('wish-status');
  var wishesList        = document.getElementById('wishes-list');
  var wishesLoading     = document.getElementById('wishes-loading');
  var wishesEmpty       = document.getElementById('wishes-empty');

  var wishModal         = document.getElementById('wish-modal');
  var wishModalBackdrop = document.getElementById('wish-modal-backdrop');
  var wishModalClose    = document.getElementById('wish-modal-close');
  var wishModalMessage  = document.getElementById('wish-modal-message');
  var wishModalAuthor   = document.getElementById('wish-modal-author');
  var wishModalDate     = document.getElementById('wish-modal-date');

  var isSubmittingWish = false;
  function openWishModal(wish) {
    if (!wishModal || !wishModalBackdrop) return;
    if (wishModalMessage) wishModalMessage.textContent = wish.message || '';
    if (wishModalAuthor)  wishModalAuthor.textContent  = wish.first_name || '';
    if (wishModalDate)    wishModalDate.textContent    = formatGeorgianDate(wish.created_at);
    if (wishesList)       wishesList.classList.add('is-paused');
    wishModal.hidden = false;
    wishModalBackdrop.hidden = false;
  }

  function closeWishModal() {
    if (wishModal) wishModal.hidden = true;
    if (wishModalBackdrop) wishModalBackdrop.hidden = true;
    if (wishesList) wishesList.classList.remove('is-paused');
  }

  function createHangingCard(wish, hintLabel) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wish-hanging-card';

    var orn = document.createElement('span');
    orn.className = 'wish-hanging-card__ornament';
    orn.setAttribute('aria-hidden', 'true');
    orn.textContent = '✦';

    var nameEl = document.createElement('span');
    nameEl.className = 'wish-hanging-card__name';
    nameEl.textContent = wish.first_name || '';

    var hint = document.createElement('span');
    hint.className = 'wish-hanging-card__hint';
    hint.textContent = hintLabel;

    btn.appendChild(orn);
    btn.appendChild(nameEl);
    btn.appendChild(hint);

    btn.addEventListener('click', function () {
      openWishModal(wish);
    });

    return btn;
  }

  function buildMarqueeHalf(rowWishes, hintLabel) {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < rowWishes.length; i += 3) {
      var chunk = rowWishes.slice(i, i + 3);
      var seg = document.createElement('div');
      seg.className = 'wish-marquee-segment';
      seg.appendChild(createStringSvg());

      var cardsWrap = document.createElement('div');
      cardsWrap.className = 'wish-string-cards';
      chunk.forEach(function (wish) {
        cardsWrap.appendChild(createHangingCard(wish, hintLabel));
      });

      seg.appendChild(cardsWrap);
      frag.appendChild(seg);
    }
    return frag;
  }

  function renderWishesWall() {
    if (!wishesList) return;
    wishesList.innerHTML = '';

    if (publishedWishes.length === 0) {
      if (wishesEmpty) wishesEmpty.hidden = false;
      return;
    }

    if (wishesEmpty) wishesEmpty.hidden = true;

    var hintLabel = document.body.classList.contains('lang-en') ? 'Read' : 'წაკითხვა';

    // Static 1–3 rows when 9 or fewer wishes
    if (publishedWishes.length <= 9) {
      for (var i = 0; i < publishedWishes.length; i += 3) {
        var chunk = publishedWishes.slice(i, i + 3);
        var row = document.createElement('div');
        row.className = 'wish-string-row';
        row.appendChild(createStringSvg());

        var cardsWrap = document.createElement('div');
        cardsWrap.className = 'wish-string-cards';
        chunk.forEach(function (wish) {
          cardsWrap.appendChild(createHangingCard(wish, hintLabel));
        });

        row.appendChild(cardsWrap);
        wishesList.appendChild(row);
      }
      return;
    }

    // 10+ wishes: distribute across 3 continuous scrolling string rows
    var rows = [[], [], []];
    publishedWishes.forEach(function (wish, idx) {
      rows[idx % 3].push(wish);
    });

    rows.forEach(function (rowWishes, rowIdx) {
      var row = document.createElement('div');
      row.className = 'wish-string-row wish-string-row--marquee' +
        (rowIdx === 1 ? ' wish-string-row--reverse' : '');

      var track = document.createElement('div');
      track.className = 'wish-marquee-track';

      // Keep speed consistent regardless of how many wishes are in the row
      var segments = Math.ceil(rowWishes.length / 3);
      track.style.setProperty('--marquee-dur', (segments * 16 + rowIdx * 3) + 's');

      // Duplicate segments once for a seamless infinite loop
      track.appendChild(buildMarqueeHalf(rowWishes, hintLabel));
      track.appendChild(buildMarqueeHalf(rowWishes, hintLabel));

      row.appendChild(track);
      wishesList.appendChild(row);
    });
  }

  if (wishModalClose) wishModalClose.addEventListener('click', closeWishModal);
  if (wishModalBackdrop) wishModalBackdrop.addEventListener('click', closeWishModal);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && wishModal && !wishModal.hidden) closeWishModal();
  });

  function createStringSvg() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'wish-string-svg');
    svg.setAttribute('viewBox', '0 0 300 60');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');

    var wire = document.createElementNS(ns, 'path');
    wire.setAttribute('class', 'wish-string-wire');
    wire.setAttribute('d', 'M 0,10 Q 150,48 300,10');
    svg.appendChild(wire);

    var bulbCoords = [
      [18, 14], [62, 22], [108, 27], [150, 29], [192, 27], [238, 22], [282, 14]
    ];
    bulbCoords.forEach(function (pt) {
      var c = document.createElementNS(ns, 'circle');
      c.setAttribute('class', 'wish-bulb');
      c.setAttribute('cx', pt[0]);
      c.setAttribute('cy', pt[1]);
      c.setAttribute('r', '3.2');
      svg.appendChild(c);
    });

    return svg;
  }

  async function loadPublishedWishes() {
    if (!wishesList || !supabaseClient) {
      if (wishesLoading) wishesLoading.hidden = true;
      return;
    }

    try {
      var res = await supabaseClient
        .from('wishes')
        .select('id, first_name, message, created_at')
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .limit(100);

      if (res.error) throw res.error;

      publishedWishes = res.data || [];
      if (wishesLoading) wishesLoading.hidden = true;
      renderWishesWall();
    } catch (err) {
      if (wishesLoading) wishesLoading.hidden = true;
      if (wishesEmpty) {
        wishesEmpty.textContent = 'სურვილების ჩატვირთვა ვერ მოხერხდა.';
        wishesEmpty.hidden = false;
      }
    }
  }

  if (wishNameInput) {
    wishNameInput.addEventListener('input', function () {
      clearFieldError(wishNameInput, wishNameError);
    });
  }

  if (wishMessageInput) {
    wishMessageInput.addEventListener('input', function () {
      clearFieldError(wishMessageInput, wishMessageError);
      if (wishCharCount) {
        wishCharCount.textContent = wishMessageInput.value.length + ' / 500';
      }
    });
  }

  if (wishesForm) {
    wishesForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      if (isSubmittingWish) return;

      wishStatus.textContent = '';
      wishStatus.className = 'estate-status';

      var firstName = wishNameInput ? wishNameInput.value.trim() : '';
      var message = wishMessageInput ? wishMessageInput.value.trim() : '';
      var isValid = true;
      var firstInvalid = null;

      if (!firstName) {
        setFieldError(wishNameInput, wishNameError, 'გთხოვთ, შეიყვანოთ თქვენი სახელი.');
        isValid = false;
        firstInvalid = firstInvalid || wishNameInput;
      }

      if (!message) {
        setFieldError(wishMessageInput, wishMessageError, 'გთხოვთ, დაწეროთ თქვენი სურვილი.');
        isValid = false;
        firstInvalid = firstInvalid || wishMessageInput;
      }

      if (!isValid) {
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (!supabaseClient) {
        wishStatus.textContent = 'კავშირის შეცდომა. გთხოვთ, განაახლოთ გვერდი.';
        wishStatus.classList.add('is-error');
        return;
      }

      isSubmittingWish = true;
      setButtonLoading(wishSubmitBtn, true, 'სურვილის გამოქვეყნება', 'ქვეყნდება...');

      try {
        var insertRes = await supabaseClient
          .from('wishes')
          .insert({
            first_name: firstName,
            message: message,
            is_published: true
          })
          .select('id, first_name, message, created_at')
          .single();

        if (insertRes.error) throw insertRes.error;

        var savedWish = insertRes.data || {
          first_name: firstName,
          message: message,
          created_at: new Date().toISOString()
        };

        publishedWishes.unshift(savedWish);
        renderWishesWall();

        wishesForm.reset();
        if (wishCharCount) wishCharCount.textContent = '0 / 500';

        wishStatus.textContent = 'მადლობა! თქვენი სურვილი წარმატებით გამოქვეყნდა.';
        wishStatus.classList.add('is-success');
      } catch (err) {
        wishStatus.textContent = 'სურვილის გაგზავნა ვერ მოხერხდა. გთხოვთ, სცადოთ თავიდან.';
        wishStatus.classList.add('is-error');
      } finally {
        isSubmittingWish = false;
        setButtonLoading(wishSubmitBtn, false, 'სურვილის გამოქვეყნება', 'ქვეყნდება...');
      }
    });
  }

  loadPublishedWishes();

  // ===== Countdown =====

  var cdTarget = new Date('2027-01-23T14:00:00+04:00').getTime();
  var cdDays   = document.getElementById('cd-days');
  var cdHours  = document.getElementById('cd-hours');
  var cdMins   = document.getElementById('cd-mins');
  var cdSecs   = document.getElementById('cd-secs');

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function tickCountdown() {
    var diff = cdTarget - Date.now();
    if (diff < 0) diff = 0;
    var d = Math.floor(diff / 86400000);
    var h = Math.floor((diff % 86400000) / 3600000);
    var m = Math.floor((diff % 3600000) / 60000);
    var s = Math.floor((diff % 60000) / 1000);
    if (cdDays)  cdDays.textContent  = pad(d);
    if (cdHours) cdHours.textContent = pad(h);
    if (cdMins)  cdMins.textContent  = pad(m);
    if (cdSecs)  cdSecs.textContent  = pad(s);
  }

  if (cdDays) {
    tickCountdown();
    setInterval(tickCountdown, 1000);
  }

  // ===== Scroll Reveal =====

  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealEls.forEach(function (el) { revealObs.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }

  // ===== Winter Snow Effect (Crystalline Snowflakes + Soft Fading Bokeh) =====

  var snowStarted = false;

  function startSnow() {
    if (snowStarted) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    snowStarted = true;

    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:20;';
    (petalsLayer || document.body).appendChild(canvas);

    var ctx = canvas.getContext('2d');
    var width = 0;
    var height = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    // 22 crystalline flakes + 32 soft-edged bokeh snow particles
    var FLAKE_COUNT = 54;
    var flakes = [];

    function createFlake(randomY) {
      var isCrystal = Math.random() < 0.42;
      return {
        isCrystal: isCrystal,
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -(10 + Math.random() * 40),
        size: isCrystal ? (5 + Math.random() * 6.5) : (2.5 + Math.random() * 5),
        speedY: isCrystal ? (0.45 + Math.random() * 0.75) : (0.35 + Math.random() * 0.9),
        swayAmp: 0.25 + Math.random() * 0.65,
        swaySpeed: 0.008 + Math.random() * 0.015,
        phase: Math.random() * Math.PI * 2,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.018,
        alpha: isCrystal ? (0.45 + Math.random() * 0.4) : (0.35 + Math.random() * 0.45)
      };
    }

    for (var i = 0; i < FLAKE_COUNT; i++) {
      flakes.push(createFlake(true));
    }

    function drawCrystal(f) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + f.alpha + ')';
      ctx.lineWidth = Math.max(0.8, f.size * 0.11);
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgb(255, 255, 255)';
      ctx.shadowBlur = 3;

      var r = f.size;
      for (var arm = 0; arm < 6; arm++) {
        ctx.rotate(Math.PI / 3);
        // Main branch
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.stroke();

        // Side chevrons
        var b1 = r * 0.55;
        var bLen = r * 0.28;
        ctx.beginPath();
        ctx.moveTo(0, -b1);
        ctx.lineTo(-bLen * 0.75, -(b1 + bLen * 0.65));
        ctx.moveTo(0, -b1);
        ctx.lineTo(bLen * 0.75, -(b1 + bLen * 0.65));
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawSoftBokeh(f) {
      var grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.size);
      grad.addColorStop(0, 'rgba(255, 255, 255, ' + f.alpha + ')');
      grad.addColorStop(0.45, 'rgba(225, 236, 248, ' + (f.alpha * 0.55) + ')');
      grad.addColorStop(1, 'rgba(225, 236, 248, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
      ctx.fill();
    }

    var rafId = null;

    function tick() {
      ctx.clearRect(0, 0, width, height);

      for (var j = 0; j < flakes.length; j++) {
        var f = flakes[j];
        f.phase += f.swaySpeed;
        f.y += f.speedY;
        f.x += Math.sin(f.phase) * f.swayAmp;
        f.angle += f.spin;

        if (f.y > height + 20) {
          flakes[j] = createFlake(false);
        } else if (f.x < -20) {
          f.x = width + 15;
        } else if (f.x > width + 20) {
          f.x = -15;
        }

        if (f.isCrystal) {
          drawCrystal(f);
        } else {
          drawSoftBokeh(f);
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    });

    rafId = requestAnimationFrame(tick);
  }

}());
