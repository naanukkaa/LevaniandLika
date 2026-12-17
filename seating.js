(function () {
  'use strict';

  var SUPABASE_URL = 'https://auynxgqslnlysvdtfnut.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_leOz7tFZvnG6x0_0TexlXg_ZCDF_pIn';

  var sb = (window.supabase && typeof window.supabase.createClient === 'function')
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true }
      })
    : null;

  var TABLE_TYPES = ['round', 'rect', 'banquet', 'main', 'couple', 'chair'];
  var RESIZABLE_TYPES = ['zone', 'circle', 'stage', 'dancefloor'];

  var seating = {
    items: [],
    assignments: [],
    guests: [],
    selectedId: null,
    activeSeat: null
  };

  var canvasEl       = document.getElementById('seating-canvas');
  var guestsListEl   = document.getElementById('seating-guests-list');
  var guestsStatEl   = document.getElementById('seating-guests-stat');
  var guestSearchEl  = document.getElementById('seating-guest-search');
  var summaryListEl  = document.getElementById('seating-summary-list');
  var inspectorEl    = document.getElementById('seating-inspector');
  var inspLabelEl    = document.getElementById('insp-label');
  var inspSeatsEl    = document.getElementById('insp-seats');
  var inspSeatsWrap  = document.getElementById('insp-seats-wrap');
  var inspRotateBtn  = document.getElementById('insp-rotate');
  var inspDeleteBtn  = document.getElementById('insp-delete');
  var printBtn       = document.getElementById('seating-print-btn');

  var seatModal      = document.getElementById('seat-modal');
  var seatBackdrop   = document.getElementById('seat-modal-backdrop');
  var seatTableTitle = document.getElementById('seat-modal-table');
  var seatTitle      = document.getElementById('seat-modal-title');
  var seatSelect     = document.getElementById('seat-guest-select');
  var seatManual     = document.getElementById('seat-manual-name');
  var seatSaveBtn    = document.getElementById('seat-save-btn');
  var seatClearBtn   = document.getElementById('seat-clear-btn');

  if (!canvasEl || !sb) return;

  function notifyError(prefix, err) {
    console.error(prefix, err);
    alert(prefix + ': ' + (err && err.message ? err.message : 'უცნობი შეცდომა'));
  }

  // Hook into sidebar nav click for Seating view
  var seatingNavBtn = document.querySelector('[data-view="seating"]');
  if (seatingNavBtn) {
    seatingNavBtn.addEventListener('click', function () {
      var titleEl = document.getElementById('topbar-title');
      var subEl = document.getElementById('topbar-subtitle');
      if (titleEl) titleEl.textContent = 'დარბაზის განლაგება';
      if (subEl) subEl.textContent = 'მაგიდები, სკამები და სტუმრების გადანაწილება';
      loadSeatingData();
    });
  }

  async function loadSeatingData() {
    var results = await Promise.all([
      sb.from('seating_items').select('*').order('created_at', { ascending: true }),
      sb.from('seat_assignments').select('*'),
      sb.from('rsvps').select('id, first_name, last_name, rsvp_guests(id, first_name, last_name)')
    ]);

    if (results[0].error) {
      notifyError('განლაგების ჩატვირთვა ვერ მოხერხდა', results[0].error);
      return;
    }

    seating.items = results[0].data || [];
    seating.assignments = results[1].error ? [] : (results[1].data || []);

    if (!results[2].error) {
      var list = [];
      (results[2].data || []).forEach(function (r) {
        list.push({ key: 'rsvp:' + r.id, name: (r.first_name + ' ' + r.last_name).trim() });
        (r.rsvp_guests || []).forEach(function (g) {
          list.push({ key: 'guest:' + g.id, name: (g.first_name + ' ' + g.last_name).trim() });
        });
      });
      seating.guests = list;
    }

    renderSeatingAll();
  }

  function isTableType(type) {
    return TABLE_TYPES.indexOf(type) !== -1;
  }

  function getAssignment(tableId, seatIndex) {
    return seating.assignments.find(function (a) {
      return a.table_id === tableId && a.seat_index === seatIndex;
    });
  }

  function getGuestSeatInfo(guestKey) {
    var a = seating.assignments.find(function (x) { return x.guest_key === guestKey; });
    if (!a) return null;
    var tbl = seating.items.find(function (t) { return t.id === a.table_id; });
    return tbl ? tbl.label : 'დასმულია';
  }

  function getInitials(name) {
    return (name || '').trim().split(/\s+/).slice(0, 2).map(function (p) {
      return p.charAt(0).toUpperCase();
    }).join('');
  }

  function renderSeatingAll() {
    renderGuestSidebar();
    renderCanvas();
    renderInspector();
    renderSummary();
  }

  // ===== Left Guest Sidebar (Search + Drag) =====
  function renderGuestSidebar() {
    if (!guestsListEl) return;
    var q = (guestSearchEl ? guestSearchEl.value : '').trim().toLowerCase();
    var seatedCount = 0;

    seating.guests.forEach(function (g) {
      if (getGuestSeatInfo(g.key)) seatedCount++;
    });

    if (guestsStatEl) {
      guestsStatEl.textContent = seatedCount + ' / ' + seating.guests.length;
    }

    guestsListEl.innerHTML = '';
    var filtered = seating.guests.filter(function (g) {
      return !q || g.name.toLowerCase().indexOf(q) !== -1;
    });

    if (filtered.length === 0) {
      guestsListEl.innerHTML = '<p style="font-size:12.5px;color:var(--ink-soft);padding:8px 0;">სტუმრები ვერ მოიძებნა.</p>';
      return;
    }

    filtered.forEach(function (g) {
      var tableLabel = getGuestSeatInfo(g.key);
      var chip = document.createElement('div');
      chip.className = 'guest-chip' + (tableLabel ? ' is-seated' : '');
      chip.draggable = true;

      var nameSpan = document.createElement('span');
      nameSpan.textContent = g.name;

      var tagSpan = document.createElement('span');
      tagSpan.className = 'guest-chip__tag';
      tagSpan.textContent = tableLabel || 'თავისუფალი';

      chip.appendChild(nameSpan);
      chip.appendChild(tagSpan);

      chip.addEventListener('dragstart', function (e) {
        e.dataTransfer.setData('application/json', JSON.stringify({
          guest_key: g.key,
          guest_name: g.name
        }));
      });

      guestsListEl.appendChild(chip);
    });
  }

  if (guestSearchEl) {
    guestSearchEl.addEventListener('input', renderGuestSidebar);
  }

  // ===== Canvas Rendering =====
  function renderCanvas() {
    canvasEl.innerHTML = '';

    seating.items.forEach(function (item) {
      var wrap = document.createElement('div');
      wrap.className = 'floor-item floor-item--' + item.item_type +
        (seating.selectedId === item.id ? ' is-selected' : '');
      wrap.style.left = item.x + 'px';
      wrap.style.top = item.y + 'px';
      wrap.style.transform = 'rotate(' + (item.rotation || 0) + 'deg)';

      if (item.item_type === 'chair') {
        buildStandaloneChair(wrap, item);
      } else if (isTableType(item.item_type)) {
        buildTableElement(wrap, item);
      } else {
        buildZoneElement(wrap, item);
      }

      // Drag item on canvas
      wrap.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.floor-resize-handle')) return;
        if (item.item_type !== 'chair' && e.target.closest('.seat-node')) return;
        e.stopPropagation();

        seating.selectedId = item.id;
        renderInspector();
        document.querySelectorAll('.floor-item').forEach(function (el) {
          el.classList.toggle('is-selected', el === wrap);
        });

        var startX = e.clientX;
        var startY = e.clientY;
        var origX = item.x;
        var origY = item.y;
        var moved = false;

        function onMove(ev) {
          if (Math.abs(ev.clientX - startX) > 3 || Math.abs(ev.clientY - startY) > 3) {
            moved = true;
          }
          if (!moved) return;
          item.x = Math.max(10, Math.min(920, origX + (ev.clientX - startX)));
          item.y = Math.max(10, Math.min(600, origY + (ev.clientY - startY)));
          wrap.style.left = item.x + 'px';
          wrap.style.top = item.y + 'px';
        }

        function onUp() {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          if (moved) {
            sb.from('seating_items')
              .update({ x: Math.round(item.x), y: Math.round(item.y) })
              .eq('id', item.id);
          }
        }

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });

      canvasEl.appendChild(wrap);
    });
  }

  function buildZoneElement(wrap, item) {
    var defaultSizes = {
      stage:      { w: 220, h: 72 },
      dj:         { w: 110, h: 64 },
      dancefloor: { w: 220, h: 140 },
      entrance:   { w: 150, h: 48 },
      zone:       { w: 180, h: 120 },
      circle:     { w: 140, h: 140 }
    };
    var def = defaultSizes[item.item_type] || { w: 160, h: 100 };
    var w = item.width || def.w;
    var h = item.height || def.h;

    var zone = document.createElement('div');
    zone.className = 'floor-zone floor-zone--' + item.item_type;
    zone.style.width = w + 'px';
    zone.style.height = h + 'px';
    zone.textContent = item.label;
    wrap.appendChild(zone);

    // Adjustable resize handle for ზონა, წრე, სცენა, საცეკვაო მოედანი
    if (RESIZABLE_TYPES.indexOf(item.item_type) !== -1) {
      var handle = document.createElement('div');
      handle.className = 'floor-resize-handle no-print';
      handle.title = 'ზომის შეცვლა';

      handle.addEventListener('pointerdown', function (e) {
        e.stopPropagation();
        var startX = e.clientX;
        var startY = e.clientY;
        var origW = w;
        var origH = h;

        function onResize(ev) {
          var newW = Math.max(60, Math.min(600, origW + (ev.clientX - startX)));
          var newH = item.item_type === 'circle'
            ? newW
            : Math.max(44, Math.min(500, origH + (ev.clientY - startY)));
          item.width = Math.round(newW);
          item.height = Math.round(newH);
          zone.style.width = item.width + 'px';
          zone.style.height = item.height + 'px';
        }

        function onUp() {
          window.removeEventListener('pointermove', onResize);
          window.removeEventListener('pointerup', onUp);
          sb.from('seating_items')
            .update({ width: item.width, height: item.height })
            .eq('id', item.id);
        }

        window.addEventListener('pointermove', onResize);
        window.addEventListener('pointerup', onUp);
      });

      wrap.appendChild(handle);
    }
  }

  function buildStandaloneChair(wrap, item) {
    wrap.style.width = '36px';
    wrap.style.height = '36px';
    var assigned = getAssignment(item.id, 1);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seat-node' + (assigned ? ' is-occupied' : '');
    btn.style.left = '18px';
    btn.style.top = '18px';
    btn.textContent = assigned ? getInitials(assigned.guest_name) : '◎';
    btn.title = assigned ? (item.label + ': ' + assigned.guest_name) : (item.label + ' (თავისუფალი)');

    wireSeatEvents(btn, item.id, 1);
    wrap.appendChild(btn);
  }

  function buildTableElement(wrap, item) {
    var seats = item.seat_count || 0;
    var occupied = seating.assignments.filter(function (a) { return a.table_id === item.id; }).length;

    var w = 190, h = 190, bodyW = 112;
    if (item.item_type === 'rect' || item.item_type === 'banquet') {
      var perSide = Math.max(2, Math.ceil(seats / 2));
      bodyW = Math.max(item.item_type === 'banquet' ? 200 : 130, perSide * 38 + 20);
      w = bodyW + 30;
      h = 148;
    } else if (item.item_type === 'main' || item.item_type === 'couple') {
      bodyW = Math.max(item.item_type === 'couple' ? 116 : 170, seats * 40 + 24);
      w = bodyW + 24;
      h = 118;
    }

    wrap.style.width = w + 'px';
    wrap.style.height = h + 'px';

    var body = document.createElement('div');
    body.className = 'floor-table-body';
    if (item.item_type !== 'round') body.style.width = bodyW + 'px';

    var lbl = document.createElement('div');
    lbl.className = 'floor-table-label';
    lbl.textContent = item.label;

    var cnt = document.createElement('div');
    cnt.className = 'floor-table-count';
    cnt.textContent = occupied + ' / ' + seats;

    body.appendChild(lbl);
    body.appendChild(cnt);
    wrap.appendChild(body);

    for (var i = 1; i <= seats; i++) {
      var pos = getSeatPosition(item.item_type, i, seats, w, h, bodyW);
      var assigned = getAssignment(item.id, i);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seat-node' + (assigned ? ' is-occupied' : '');
      btn.style.left = pos.x + 'px';
      btn.style.top = pos.y + 'px';
      btn.textContent = assigned ? getInitials(assigned.guest_name) : String(i);
      btn.title = assigned ? (i + '. ' + assigned.guest_name) : ('სკამი #' + i + ' (თავისუფალი)');

      wireSeatEvents(btn, item.id, i);
      wrap.appendChild(btn);
    }
  }

  function wireSeatEvents(btn, tableId, seatIdx) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      openSeatModal(tableId, seatIdx);
    });

    btn.addEventListener('dragover', function (e) {
      e.preventDefault();
      btn.classList.add('is-drag-over');
    });

    btn.addEventListener('dragleave', function () {
      btn.classList.remove('is-drag-over');
    });

    btn.addEventListener('drop', function (e) {
      e.preventDefault();
      btn.classList.remove('is-drag-over');
      try {
        var payload = JSON.parse(e.dataTransfer.getData('application/json'));
        if (payload && payload.guest_name) {
          assignGuestToSeat(tableId, seatIdx, payload.guest_key || null, payload.guest_name);
        }
      } catch (err) {}
    });
  }

  function getSeatPosition(type, idx, total, w, h, bodyW) {
    if (type === 'round') {
      var angle = ((2 * Math.PI) / total) * (idx - 1) - Math.PI / 2;
      var r = 76;
      return { x: w / 2 + Math.cos(angle) * r, y: h / 2 + Math.sin(angle) * r };
    }
    if (type === 'main' || type === 'couple') {
      var stepM = bodyW / (total + 1);
      return { x: (w - bodyW) / 2 + stepM * idx, y: 18 };
    }
    var topCount = Math.ceil(total / 2);
    var isTop = idx <= topCount;
    var rowCount = isTop ? topCount : (total - topCount);
    var posInRow = isTop ? idx : (idx - topCount);
    var stepR = bodyW / (rowCount + 1);
    return {
      x: (w - bodyW) / 2 + stepR * posInRow,
      y: isTop ? 18 : h - 18
    };
  }

  canvasEl.addEventListener('pointerdown', function () {
    seating.selectedId = null;
    renderInspector();
    document.querySelectorAll('.floor-item').forEach(function (el) {
      el.classList.remove('is-selected');
    });
  });

  // ===== Add / Edit / Delete Floorplan Items =====
  document.querySelectorAll('[data-add-item]').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      var type = btn.dataset.addItem;
      var tableCount = seating.items.filter(function (i) {
        return i.item_type === 'round' || i.item_type === 'rect' || i.item_type === 'banquet';
      }).length;
      var chairCount = seating.items.filter(function (i) { return i.item_type === 'chair'; }).length;

      var defaults = {
        round:      { label: 'მაგიდა ' + (tableCount + 1), seat_count: 8,  x: 80 + (tableCount % 4) * 210, y: 150 + Math.floor(tableCount / 4) * 200 },
        rect:       { label: 'მაგიდა ' + (tableCount + 1), seat_count: 8,  x: 80 + (tableCount % 3) * 240, y: 160 },
        banquet:    { label: 'საბანკეტო ' + (tableCount + 1), seat_count: 12, x: 100, y: 200 },
        main:       { label: 'მთავარი მაგიდა', seat_count: 6, x: 340, y: 30 },
        couple:     { label: 'ნეფე-დედოფალი',  seat_count: 2, x: 420, y: 30 },
        chair:      { label: 'სკამი ' + (chairCount + 1), seat_count: 1, x: 120 + chairCount * 44, y: 110 },
        stage:      { label: 'სცენა',                 seat_count: 0, x: 380, y: 20,  width: 240, height: 72 },
        dj:         { label: 'DJ',                    seat_count: 0, x: 40,  y: 30,  width: 110, height: 64 },
        dancefloor: { label: 'საცეკვაო მოედანი',      seat_count: 0, x: 380, y: 240, width: 220, height: 140 },
        entrance:   { label: 'შესასვლელი/გასასვლელი', seat_count: 0, x: 420, y: 580, width: 160, height: 48 },
        zone:       { label: 'ზონა',                  seat_count: 0, x: 140, y: 300, width: 180, height: 120 },
        circle:     { label: 'წრე',                   seat_count: 0, x: 640, y: 300, width: 140, height: 140 }
      };

      var d = defaults[type];
      var payload = {
        item_type: type,
        label: d.label,
        seat_count: d.seat_count,
        x: d.x,
        y: d.y
      };
      if (d.width) payload.width = d.width;
      if (d.height) payload.height = d.height;

      var res = await sb.from('seating_items').insert(payload).select().single();

      if (res.error) {
        notifyError('ელემენტის დამატება ვერ მოხერხდა', res.error);
        return;
      }

      if (res.data) {
        seating.items.push(res.data);
        seating.selectedId = res.data.id;
        renderSeatingAll();
      }
    });
  });

  function renderInspector() {
    if (!inspectorEl) return;
    var item = seating.items.find(function (i) { return i.id === seating.selectedId; });
    if (!item) {
      inspectorEl.hidden = true;
      return;
    }
    inspectorEl.hidden = false;
    inspLabelEl.value = item.label;
    var hasMultiSeats = isTableType(item.item_type) && item.item_type !== 'chair';
    inspSeatsWrap.hidden = !hasMultiSeats;
    if (hasMultiSeats) inspSeatsEl.value = item.seat_count;
  }

  if (inspLabelEl) {
    inspLabelEl.addEventListener('change', async function () {
      var item = seating.items.find(function (i) { return i.id === seating.selectedId; });
      if (!item) return;
      item.label = inspLabelEl.value.trim() || item.label;
      var res = await sb.from('seating_items').update({ label: item.label }).eq('id', item.id);
      if (res.error) notifyError('შენახვა ვერ მოხერხდა', res.error);
      renderSeatingAll();
    });
  }

  if (inspSeatsEl) {
    inspSeatsEl.addEventListener('change', async function () {
      var item = seating.items.find(function (i) { return i.id === seating.selectedId; });
      if (!item) return;
      var val = Math.max(1, Math.min(24, parseInt(inspSeatsEl.value, 10) || 1));
      item.seat_count = val;
      await sb.from('seating_items').update({ seat_count: val }).eq('id', item.id);
      await sb.from('seat_assignments').delete().eq('table_id', item.id).gt('seat_index', val);
      seating.assignments = seating.assignments.filter(function (a) {
        return !(a.table_id === item.id && a.seat_index > val);
      });
      renderSeatingAll();
    });
  }

  if (inspRotateBtn) {
    inspRotateBtn.addEventListener('click', async function () {
      var item = seating.items.find(function (i) { return i.id === seating.selectedId; });
      if (!item) return;
      item.rotation = ((item.rotation || 0) + 45) % 360;
      await sb.from('seating_items').update({ rotation: item.rotation }).eq('id', item.id);
      renderCanvas();
    });
  }

  if (inspDeleteBtn) {
    inspDeleteBtn.addEventListener('click', async function () {
      var item = seating.items.find(function (i) { return i.id === seating.selectedId; });
      if (!item || !confirm('წავშალოთ „' + item.label + '“?')) return;
      var res = await sb.from('seating_items').delete().eq('id', item.id);
      if (res.error) {
        notifyError('წაშლა ვერ მოხერხდა', res.error);
        return;
      }
      seating.items = seating.items.filter(function (i) { return i.id !== item.id; });
      seating.assignments = seating.assignments.filter(function (a) { return a.table_id !== item.id; });
      seating.selectedId = null;
      renderSeatingAll();
    });
  }

  // ===== Assign / Clear Seat =====
  async function assignGuestToSeat(tableId, seatIndex, guestKey, guestName) {
    if (guestKey) {
      await sb.from('seat_assignments').delete().eq('guest_key', guestKey);
      seating.assignments = seating.assignments.filter(function (a) {
        return a.guest_key !== guestKey;
      });
    }

    var res = await sb.from('seat_assignments').upsert({
      table_id: tableId,
      seat_index: seatIndex,
      guest_key: guestKey,
      guest_name: guestName
    }, { onConflict: 'table_id,seat_index' }).select().single();

    if (res.error) {
      notifyError('სტუმრის დასმა ვერ მოხერხდა', res.error);
      return;
    }

    if (res.data) {
      seating.assignments = seating.assignments.filter(function (a) {
        return !(a.table_id === tableId && a.seat_index === seatIndex);
      });
      seating.assignments.push(res.data);
      renderSeatingAll();
    }
  }

  async function clearSeat(tableId, seatIndex) {
    await sb.from('seat_assignments').delete().eq('table_id', tableId).eq('seat_index', seatIndex);
    seating.assignments = seating.assignments.filter(function (a) {
      return !(a.table_id === tableId && a.seat_index === seatIndex);
    });
    renderSeatingAll();
  }

  // ===== Seat Click Modal =====
  function openSeatModal(tableId, seatIndex) {
    var table = seating.items.find(function (t) { return t.id === tableId; });
    var current = getAssignment(tableId, seatIndex);
    seating.activeSeat = { tableId: tableId, seatIndex: seatIndex };

    seatTableTitle.textContent = table ? table.label : '';
    seatTitle.textContent = 'სკამი #' + seatIndex;
    seatManual.value = (current && !current.guest_key) ? current.guest_name : '';
    seatClearBtn.hidden = !current;

    seatSelect.innerHTML = '<option value="">— აირჩიეთ სტუმარი —</option>';
    seating.guests.forEach(function (g) {
      var opt = document.createElement('option');
      opt.value = g.key;
      var seatedAt = getGuestSeatInfo(g.key);
      opt.textContent = g.name + (seatedAt ? ' (' + seatedAt + ')' : '');
      if (current && current.guest_key === g.key) opt.selected = true;
      seatSelect.appendChild(opt);
    });

    seatModal.hidden = false;
    seatBackdrop.hidden = false;
  }

  function closeSeatModal() {
    seatModal.hidden = true;
    seatBackdrop.hidden = true;
    seating.activeSeat = null;
  }

  document.getElementById('seat-modal-close').addEventListener('click', closeSeatModal);
  document.getElementById('seat-cancel-btn').addEventListener('click', closeSeatModal);
  seatBackdrop.addEventListener('click', closeSeatModal);

  seatSaveBtn.addEventListener('click', async function () {
    if (!seating.activeSeat) return;
    var manual = seatManual.value.trim();
    var selectedKey = seatSelect.value;

    if (manual) {
      await assignGuestToSeat(seating.activeSeat.tableId, seating.activeSeat.seatIndex, null, manual);
    } else if (selectedKey) {
      var g = seating.guests.find(function (x) { return x.key === selectedKey; });
      if (g) await assignGuestToSeat(seating.activeSeat.tableId, seating.activeSeat.seatIndex, g.key, g.name);
    }
    closeSeatModal();
  });

  seatClearBtn.addEventListener('click', async function () {
    if (!seating.activeSeat) return;
    await clearSeat(seating.activeSeat.tableId, seating.activeSeat.seatIndex);
    closeSeatModal();
  });

  // ===== Georgian Table-by-Table Summary =====
  function renderSummary() {
    if (!summaryListEl) return;
    summaryListEl.innerHTML = '';

    var tables = seating.items.filter(function (i) {
      return isTableType(i.item_type);
    });

    if (tables.length === 0) {
      summaryListEl.innerHTML = '<p style="font-size:13.5px;color:var(--ink-soft);">მაგიდები ჯერ არ არის დამატებული.</p>';
      return;
    }

    tables.forEach(function (tbl) {
      var guests = seating.assignments
        .filter(function (a) { return a.table_id === tbl.id; })
        .sort(function (a, b) { return a.seat_index - b.seat_index; })
        .map(function (a) { return a.guest_name; });

      var row = document.createElement('div');
      row.className = 'seating-summary__row';

      var strong = document.createElement('strong');
      strong.textContent = tbl.label + ' (' + guests.length + '/' + tbl.seat_count + ') — ';

      var names = document.createElement('span');
      names.textContent = guests.length ? guests.join(', ') : 'სტუმრები ჯერ არ არის დასმული';

      row.appendChild(strong);
      row.appendChild(names);
      summaryListEl.appendChild(row);
    });
  }

  if (printBtn) {
    printBtn.addEventListener('click', function () {
      window.print();
    });
  }
})();
