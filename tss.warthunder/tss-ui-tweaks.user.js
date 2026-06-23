// ==UserScript==
// @name         TSS UI Tweaks
// @namespace    https://github.com/lxmbda/TSS-UI-Tweaks
// @version      1.0
// @description  Small UI Tweaks for the TSS Tournament Bracket view
// @author       lxmbda
// @match        https://tss.warthunder.com/*
// @run-at       document-end
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        unsafeWindow
// @downloadURL  https://raw.githubusercontent.com/lxmbda/TSS-UI-Tweaks/main/tss.warthunder/tss-ui-tweaks.user.js
// @updateURL    https://raw.githubusercontent.com/lxmbda/TSS-UI-Tweaks/main/tss.warthunder/tss-ui-tweaks.user.js
// ==/UserScript==

(function () {
    'use strict';

    const CYAN        = '#1496ad';
    const CYAN_LOSE   = '#09454f';
    const LEADER_BG   = '#062e36';
    const ROW_PAD     = '4px';

    const GAME_W      = '220px';
    const COL_GAP     = '70px';
    const ROW_GAP     = '10px';

    const HL_TEAM     = 'tss-myteam-highlight';
    const HL_ROW      = 'tss-myteam-row';
    const TTL_MS      = 14 * 24 * 60 * 60 * 1000;
    const STORE_PREFIX = 'tss_team_';

    const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
    const storeKey = id => STORE_PREFIX + id;
    const cssEsc = v => (window.CSS && CSS.escape) ? CSS.escape(v) : String(v).replace(/["\\]/g, '\\$&');
    const norm = s => (s || '').replace(/\s+/g, ' ').trim();
    const normLc = s => norm(s).toLowerCase();

    let _alnumRe;
    try { _alnumRe = new RegExp('[^\\p{L}\\p{N}]', 'gu'); }
    catch (e) { _alnumRe = /[^a-z0-9]/g; }
    const alnum = s => normLc(s).replace(_alnumRe, '');

    function resolveTournamentId() {
        const valid = v => (v != null && /^\d+$/.test(String(v).trim())) ? String(v).trim() : null;

        const fromUrl = valid(new URLSearchParams(location.search).get('id'));
        if (fromUrl) return fromUrl;

        try {
            const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
            const fromGlobal = valid(w && w.TOURNAMENT_ID);
            if (fromGlobal) return fromGlobal;
        } catch (e) {}

        const anchor = document.querySelector('a[data-tss="main_menu"]');
        const fromMenu = anchor && (anchor.getAttribute('onclick') || '')
            .match(/viewerBlock\(\s*['"][^'"]*['"]\s*,\s*(\d+)/);
        if (fromMenu && valid(fromMenu[1])) return fromMenu[1];

        const infoEl = document.querySelector('[onclick*="infoTeam("]');
        const fromInfo = infoEl && (infoEl.getAttribute('onclick') || '')
            .match(/infoTeam\(\s*\d+\s*,\s*(\d+)/);
        if (fromInfo && valid(fromInfo[1])) return fromInfo[1];

        return null;
    }
    const tournamentId = resolveTournamentId();

    const css = `
        div[txt-block-name="info_bracket"] {
            position: relative !important;
            left: 50% !important;
            width: calc(100vw - var(--tss-sbw, 17px)) !important;
            margin-left: calc(-50vw + (var(--tss-sbw, 17px) / 2)) !important;
            margin-right: 0 !important;
            padding-left: 20px !important;
            padding-right: 20px !important;
            box-sizing: border-box !important;
        }
        div[txt-block-name="info_bracket"] #tournament_bracket_block,
        div[txt-block-name="info_bracket"] #group_bracket_block,
        div[txt-block-name="info_bracket"] #my_group_block {
            width: 100% !important;
            max-width: none !important;
        }
        div[txt-block-name="info_bracket"] #tournament_bracket_block {
            height: auto !important;
            max-height: none !important;
            overflow-y: visible !important;
        }

        .team_container.${HL_TEAM},
        .team_container.${HL_TEAM}.highlight {
            background-color: ${CYAN} !important;
            background-image: none !important;
            color: #ffffff !important;
            box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.28) !important;
        }
        .team_container.${HL_TEAM} a { color: #ffffff !important; }
        .team_container.${HL_TEAM}.lose,
        .team_container.${HL_TEAM}.lose.highlight {
            background-color: ${CYAN_LOSE} !important;
        }

        #table_group_bracket > tr.${HL_ROW} > td,
        #table_group_bracket > tr.${HL_ROW}:hover > td {
            background-color: ${LEADER_BG} !important;
        }

        #table_group_bracket > tr > td {
            padding-top: ${ROW_PAD} !important;
            padding-bottom: ${ROW_PAD} !important;
            line-height: 1.25 !important;
            height: auto !important;
            vertical-align: middle !important;
        }
        #table_group_bracket img { max-height: 22px !important; width: auto !important; }

        #show_match_group { margin-left: 0 !important; margin-right: 0 !important; }

        #show_match_group [class*="col-"][class*="-12"],
        #show_match_group .header_param_tournament,
        #show_match_group .info_tournament_headers {
            display: block !important;
            float: none !important;
            clear: both !important;
            width: 100% !important;
            max-width: 100% !important;
        }

        #show_match_group [class*="col-"]:has(.team_container) {
            display: inline-block !important;
            vertical-align: top !important;
            float: none !important;
            width: ${GAME_W} !important;
            max-width: ${GAME_W} !important;
            margin: 0 ${COL_GAP} ${ROW_GAP} 0 !important;
            padding-left: 0 !important;
            padding-right: 0 !important;
        }

        .tss-ht-wrap { display: inline-flex; align-items: center; gap: 6px; vertical-align: middle; }
        .tss-ht-sep  { opacity: 0.4; margin: 0 6px; font-weight: 400; }
        .tss-ht-select {
            max-width: 220px; padding: 4px 6px;
            background: rgba(0, 0, 0, 0.35); color: #e8e8e8;
            border: 1px solid rgba(255, 255, 255, 0.25); border-radius: 3px; font-size: 13px;
        }
        .tss-ht-select option { background: #1b1b1b; color: #e8e8e8; }
        .tss-ht-btn { cursor: pointer; }
    `;

    function injectStyles() {
        const style = document.createElement('style');
        style.id = 'tss-fullwidth-bracket';
        style.textContent = css;
        (document.head || document.documentElement).appendChild(style);
    }

    function setScrollbarWidth() {
        const probe = document.createElement('div');
        probe.style.cssText =
            'visibility:hidden;overflow:scroll;position:absolute;top:-9999px;width:100px;height:100px;';
        document.body.appendChild(probe);
        const sbw = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        document.documentElement.style.setProperty('--tss-sbw', sbw + 'px');
    }

    function loadEntry(id) {
        try {
            const raw = GM_getValue(storeKey(id), null);
            if (!raw) return null;
            const data = (typeof raw === 'string') ? JSON.parse(raw) : raw;
            if (!data || !data.savedAt) return null;
            if (Date.now() - data.savedAt > TTL_MS) { GM_deleteValue(storeKey(id)); return null; }
            return data;
        } catch (e) { return null; }
    }
    function saveEntry(id, patch) {
        const current = loadEntry(id) || { tournamentId: id, teams: [], selectedId: null, selectedName: null };
        const data = Object.assign(current, patch, { savedAt: Date.now() });
        try { GM_setValue(storeKey(id), JSON.stringify(data)); } catch (e) {}
        return data;
    }
    function purgeExpired() {
        try {
            GM_listValues().forEach(k => {
                if (k.indexOf(STORE_PREFIX) !== 0) return;
                try {
                    const d = JSON.parse(GM_getValue(k, '{}'));
                    if (!d.savedAt || (Date.now() - d.savedAt > TTL_MS)) GM_deleteValue(k);
                } catch (e) { GM_deleteValue(k); }
            });
        } catch (e) {}
    }

    function scanTeams() {
        const root = document.querySelector('[txt-block-name="info_bracket"]') || document;
        const byId = new Map();
        $$('.team_container[data-resultid]', root).forEach(el => {
            const id = (el.getAttribute('data-resultid') || '').trim();
            if (!id) return;
            const nameEl = el.querySelector('.team_container.name') || el.querySelector('[name$="Name"]');
            const name = norm(nameEl ? nameEl.textContent : el.textContent);
            if (!name) return;
            if (!byId.has(id)) byId.set(id, new Map());
            const counts = byId.get(id);
            counts.set(name, (counts.get(name) || 0) + 1);
        });
        const teams = [];
        byId.forEach((counts, id) => {
            let best = null, bestN = -1;
            counts.forEach((n, name) => {
                if (n > bestN || (n === bestN && best !== null && name.length < best.length)) {
                    best = name; bestN = n;
                }
            });
            if (best) teams.push({ id, name: best });
        });
        teams.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
        return teams;
    }

    function clearHighlight() {
        $$('.' + HL_TEAM).forEach(el => el.classList.remove(HL_TEAM));
        $$('#table_group_bracket tr.' + HL_ROW).forEach(tr => {
            $$(':scope > td', tr).forEach(td => td.style.removeProperty('background-color'));
        });
        $$('.' + HL_ROW).forEach(el => el.classList.remove(HL_ROW));
    }
    function applyLeaderboardHighlight(name, resultId) {
        const sel   = name ? alnum(name) : '';
        const idStr = (resultId != null && resultId !== '') ? String(resultId).trim() : '';
        if (!sel && !idStr) return;

        const rows = $$('#table_group_bracket > tr');
        const cellOf = tr =>
            tr.querySelector('td.link_team') ||
            tr.querySelector('td[onclick*="infoTeam("]') ||
            $$(':scope > td', tr)[1] || null;
        const mark = tr => {
            tr.classList.add(HL_ROW);
            $$(':scope > td', tr).forEach(td =>
                td.style.setProperty('background-color', LEADER_BG, 'important'));
        };

        let hit = false;
        rows.forEach(tr => {
            const cell = cellOf(tr); if (!cell) return;
            let m = false;
            if (sel && alnum(cell.textContent) === sel) m = true;
            if (!m && idStr) {
                const mm = (cell.getAttribute('onclick') || '').match(/infoTeam\(\s*(\d+)/);
                if (mm && mm[1] === idStr) m = true;
            }
            if (m) { mark(tr); hit = true; }
        });
        if (hit) return;

        if (!sel) return;
        rows.forEach(tr => {
            const cell = cellOf(tr); if (!cell) return;
            const cellA = alnum(cell.textContent);
            if (!cellA) return;
            const idx = sel.indexOf(cellA);
            if (idx < 0) return;
            const rest = sel.slice(0, idx) + sel.slice(idx + cellA.length);
            if (/^\d*$/.test(rest)) mark(tr);
        });
    }
    function applyHighlight(resultId, name) {
        clearHighlight();
        if (resultId) {
            $$('.team_container[data-resultid="' + cssEsc(resultId) + '"]')
                .forEach(el => el.classList.add(HL_TEAM));
        }
        applyLeaderboardHighlight(name, resultId);
    }

    function buildUI() {
        if (document.getElementById('tss-ht-wrap')) return true;
        const anchor = document.querySelector('a[data-tss="main_menu"]');
        if (!anchor) return false;
        const bar = anchor.parentElement;

        const wrap = document.createElement('span');
        wrap.id = 'tss-ht-wrap'; wrap.className = 'tss-ht-wrap';

        const sep = document.createElement('span');
        sep.className = 'tss-ht-sep'; sep.textContent = '|';

        const refreshBtn = document.createElement('a');
        refreshBtn.className = 'btn btn-other_bottom tss-ht-btn';
        refreshBtn.title = 'Re-pull the list of teams from the bracket';
        refreshBtn.innerHTML = '<span class="glyphicon glyphicon-refresh"></span>';

        const select = document.createElement('select');
        select.id = 'tss-ht-select'; select.className = 'tss-ht-select';
        select.title = 'Pick the team to highlight';

        const setBtn = document.createElement('a');
        setBtn.className = 'btn btn-other_bottom tss-ht-btn';
        setBtn.textContent = 'Set';
        setBtn.title = 'Highlight the selected team (blank entry + Set = clear)';

        wrap.appendChild(sep);
        wrap.appendChild(refreshBtn);
        wrap.appendChild(select);
        wrap.appendChild(setBtn);
        bar.appendChild(wrap);

        refreshBtn.addEventListener('click', e => { e.preventDefault(); doRefresh(true); });
        setBtn.addEventListener('click',   e => { e.preventDefault(); doSet(); });
        return true;
    }

    function populateSelect(teams, selectedId) {
        const sel = document.getElementById('tss-ht-select');
        if (!sel) return;
        sel.innerHTML = '';
        const ph = document.createElement('option');
        ph.value = '';
        ph.textContent = teams.length ? 'Highlight team…' : 'No teams - open Bracket, then Refresh';
        sel.appendChild(ph);
        teams.forEach(t => {
            const o = document.createElement('option');
            o.value = t.id; o.textContent = t.name;
            if (t.id === selectedId) o.selected = true;
            sel.appendChild(o);
        });
    }

    function selectedOptionName(sel) {
        return (sel && sel.selectedIndex >= 0) ? sel.options[sel.selectedIndex].textContent : null;
    }

    function doRefresh(persist) {
        const teams = scanTeams();
        const entry = loadEntry(tournamentId) || {};
        const sel = document.getElementById('tss-ht-select');
        const keepSel  = (sel && sel.value) || entry.selectedId || null;
        populateSelect(teams.length ? teams : (entry.teams || []), keepSel);
        const keepName = selectedOptionName(document.getElementById('tss-ht-select')) || entry.selectedName || null;
        if (persist) {
            saveEntry(tournamentId, {
                teams: teams.length ? teams : (entry.teams || []),
                selectedId: keepSel || null,
                selectedName: keepName || null
            });
        }
        if (keepSel) applyHighlight(keepSel, keepName);
    }

    function doSet() {
        const sel = document.getElementById('tss-ht-select');
        if (!sel) return;
        const id = sel.value;
        if (!id) {
            applyHighlight(null, null);
            saveEntry(tournamentId, { selectedId: null, selectedName: null });
            return;
        }
        const name = selectedOptionName(sel);
        applyHighlight(id, name);
        const teams = scanTeams();
        const entry = loadEntry(tournamentId) || {};
        saveEntry(tournamentId, {
            teams: teams.length ? teams : (entry.teams || []),
            selectedId: id,
            selectedName: name
        });
    }

    let observer = null;
    function observeBracket() {
        const block = document.querySelector('[txt-block-name="info_bracket"]');
        if (!block || observer) return;
        let timer = null;
        observer = new MutationObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                const entry = loadEntry(tournamentId);
                const teams = scanTeams();
                if (teams.length) {
                    const sel = document.getElementById('tss-ht-select');
                    const keepSel = (sel && sel.value) || (entry && entry.selectedId) || null;
                    populateSelect(teams, keepSel);
                }
                if (entry && entry.selectedId) applyHighlight(entry.selectedId, entry.selectedName);
            }, 250);
        });
        observer.observe(block, { childList: true, subtree: true });
    }

    purgeExpired();
    injectStyles();
    setScrollbarWidth();
    window.addEventListener('resize', setScrollbarWidth);

    if (!tournamentId) return;

    const INIT_MAX_TRIES = 20;
    const INIT_RETRY_MS  = 500;
    (function init(tries) {
        tries = tries || 0;
        if (!buildUI()) {
            if (tries < INIT_MAX_TRIES) setTimeout(() => init(tries + 1), INIT_RETRY_MS);
            return;
        }
        const entry = loadEntry(tournamentId);
        const teams = scanTeams();
        const list = teams.length ? teams : (entry && entry.teams ? entry.teams : []);
        populateSelect(list, entry ? entry.selectedId : null);
        if (entry && entry.selectedId) applyHighlight(entry.selectedId, entry.selectedName);
        observeBracket();
    })();
})();