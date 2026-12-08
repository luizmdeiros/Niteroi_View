/**
 * LayerManager - Painel de camadas embutido na timeline com sub-abas,
 * linha do tempo de mapas datados, controle de opacidade, zoom para extensão,
 * sincronização com a timeline principal e ficha de metadados (catalogo.json).
 */
class LayerManager {
  constructor(map, containerId, tabs) {
    this.map = map;
    this.tabs = tabs;
    this.container = document.getElementById(containerId);
    this.tabActiva = tabs.length > 0 ? tabs[0].key : null;
    this.openFichaKey = null;
    this.catalogoById = {};
    this.controlsByKey = {};
    this.render();
  }

  /**
   * Recebe o array `itens` do catalogo.json e indexa por `id`.
   */
  setCatalogo(itens) {
    if (!Array.isArray(itens)) return;
    this.catalogoById = {};
    itens.forEach((item) => {
      if (item && item.id) {
        this.catalogoById[item.id] = item;
      }
    });
    this.render();
  }

  getCatalogoItem(item) {
    if (!item.catalogoId) return null;
    return this.catalogoById[item.catalogoId] || null;
  }

  getItemTitulo(item, cat) {
    return (cat && cat.titulo) || item.label;
  }

  getItemAno(item, cat) {
    if (typeof item.ano === 'number') return item.ano;
    if (cat && typeof cat.ano === 'number') return cat.ano;
    return null;
  }

  getItemSubtitulo(item, cat) {
    if (item.subtitulo) return item.subtitulo;
    const partes = [];
    const autoria = (cat && (cat.autor || cat.editor || cat.acervo)) || item.fonte;
    const escala = (cat && cat.escala) || item.escala;
    if (autoria) partes.push(autoria);
    if (escala) partes.push(escala);
    return partes.join(' · ');
  }

  hasFicha(item, cat) {
    return Boolean(cat || item.meta || item.georref || item.fonte || item.licenca);
  }

  render() {
    if (!this.container) return;

    const panel = this.container.parentElement;
    const prevScroll = panel ? panel.scrollTop : 0;

    this.container.innerHTML = '';
    this.controlsByKey = {};

    // 1. Barra de sub-abas
    const nav = document.createElement('div');
    nav.className = 'layers-subtabs';

    this.tabs.forEach((tab) => {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'layers-subtab' + (tab.key === this.tabActiva ? ' active' : '');
      botao.textContent = tab.label;
      botao.addEventListener('click', () => {
        this.tabActiva = tab.key;
        this.openFichaKey = null;
        this.render();
      });
      nav.appendChild(botao);
    });

    this.container.appendChild(nav);

    // 2. Conteúdo da sub-aba ativa
    const tabAtual = this.tabs.find((t) => t.key === this.tabActiva);
    if (!tabAtual || tabAtual.items.length === 0) {
      const vazio = document.createElement('div');
      vazio.className = 'layers-empty-state';
      vazio.textContent = 'Nenhuma camada configurada nesta categoria ainda.';
      this.container.appendChild(vazio);
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'ma-wrap';

    // Cabeçalho da aba + contador de camadas ativas
    const ativosCount = tabAtual.items.filter((it) => it.layer.getVisible()).length;
    const header = document.createElement('div');
    header.className = 'ma-header';

    const titleEl = document.createElement('div');
    titleEl.className = 'ma-header-title';
    titleEl.textContent = tabAtual.label;

    const countEl = document.createElement('div');
    countEl.className = 'ma-count';
    const singular = tabAtual.key === 'mapas-antigos' ? 'mapa ativo' : 'camada ativa';
    const plural = tabAtual.key === 'mapas-antigos' ? 'mapas ativos' : 'camadas ativas';
    countEl.textContent = `${ativosCount} ${ativosCount === 1 ? singular : plural}`;

    header.appendChild(titleEl);
    header.appendChild(countEl);
    wrap.appendChild(header);

    // Mini linha do tempo (quando há mapas datados entre 1820 e 2020)
    const minYear = 1820;
    const maxYear = 2025;
    const itensDatados = tabAtual.items
        .map((it) => ({ item: it, cat: this.getCatalogoItem(it) }))
        .map(({ item, cat }) => ({
          item,
          cat,
          ano: this.getItemAno(item, cat)
        }))
        .filter((x) => typeof x.ano === 'number' && x.ano >= minYear && x.ano <= maxYear);

    if (itensDatados.length > 0) {
      const tl = document.createElement('div');
      tl.className = 'ma-timeline';

      const track = document.createElement('div');
      track.className = 'ma-timeline-track';
      tl.appendChild(track);

      itensDatados.forEach(({ item, cat, ano }) => {
        const ativo = item.layer.getVisible();
        const pos = (((ano - minYear) / (maxYear - minYear)) * 100).toFixed(1);
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'ma-dot' + (ativo ? ' on' : '');
        dot.style.left = `${pos}%`;
        dot.title = `${ano} — ${this.getItemTitulo(item, cat)}`;
        dot.setAttribute('aria-label', `${ano} — ${this.getItemTitulo(item, cat)}`);
        dot.addEventListener('click', () => {
          this.openFichaKey = item.key;
          this.render();
          const rowEl = this.container.querySelector(`[data-layer-key="${item.key}"]`);
          if (rowEl) {
            rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
        tl.appendChild(dot);
      });

      const minLbl = document.createElement('span');
      minLbl.className = 'ma-timeline-min';
      minLbl.textContent = String(minYear);

      const maxLbl = document.createElement('span');
      maxLbl.className = 'ma-timeline-max';
      maxLbl.textContent = String(maxYear);

      tl.appendChild(minLbl);
      tl.appendChild(maxLbl);
      wrap.appendChild(tl);
    }

    // Lista de cartões
    const listPanel = document.createElement('div');
    listPanel.className = 'ma-panel';

    tabAtual.items.forEach((item) => {
      listPanel.appendChild(this.renderRow(item));
    });

    wrap.appendChild(listPanel);
    this.container.appendChild(wrap);

    if (panel) {
      panel.scrollTop = prevScroll;
    }
  }

  renderRow(item) {
    const cat = this.getCatalogoItem(item);
    const ativo = item.layer.getVisible();
    const fichaAberta = this.openFichaKey === item.key;
    const ano = this.getItemAno(item, cat);
    const titulo = this.getItemTitulo(item, cat);
    const subtitulo = this.getItemSubtitulo(item, cat);

    const row = document.createElement('div');
    row.className = 'ma-row' + (ativo ? ' on' : '');
    row.dataset.layerKey = item.key;

    const top = document.createElement('div');
    top.className = 'ma-top';

    // Selo de ano ou categoria
    const badge = document.createElement('div');
    if (typeof ano === 'number' && ano > 0) {
      badge.className = 'ma-year';
      badge.textContent = String(ano);
    } else if (ano === 0 || (cat && cat.data === 's.d.')) {
      badge.className = 'ma-year';
      badge.textContent = 's.d.';
    } else {
      badge.className = 'ma-year ma-tag';
      badge.textContent = item.tag || 'Camada';
    }
    top.appendChild(badge);

    // Título e subtítulo
    const info = document.createElement('div');
    info.className = 'ma-info';

    const titleEl = document.createElement('p');
    titleEl.className = 'ma-title';
    titleEl.textContent = titulo;
    info.appendChild(titleEl);

    if (subtitulo) {
      const subEl = document.createElement('p');
      subEl.className = 'ma-sub';
      subEl.title = subtitulo;
      subEl.textContent = subtitulo;
      info.appendChild(subEl);
    }
    top.appendChild(info);

    // Botão de ficha técnica (i)
    if (this.hasFicha(item, cat)) {
      const infoBtn = document.createElement('button');
      infoBtn.type = 'button';
      infoBtn.className = 'ma-icon' + (fichaAberta ? ' open' : '');
      infoBtn.title = 'Ficha de metadados';
      infoBtn.setAttribute('aria-label', `Ficha de metadados: ${titulo}`);
      infoBtn.setAttribute('aria-expanded', String(fichaAberta));
      infoBtn.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z"/></svg>';
      infoBtn.addEventListener('click', () => {
        this.openFichaKey = this.openFichaKey === item.key ? null : item.key;
        this.render();
      });
      top.appendChild(infoBtn);
    }

    // Switch de ativação
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'ma-sw' + (ativo ? ' on' : '');
    sw.setAttribute('role', 'switch');
    sw.setAttribute('aria-checked', String(ativo));
    sw.setAttribute('aria-label', `Ativar camada ${titulo}`);
    sw.addEventListener('click', () => {
      const novoEstado = !item.layer.getVisible();
      item.layer.setVisible(novoEstado);
      if (typeof item.onToggle === 'function') {
        item.onToggle(novoEstado);
      }
      this.render();
    });
    top.appendChild(sw);

    row.appendChild(top);

    // Área expandida: opacidade, ações (extensão e ano na timeline) e ficha
    const mostrarOpacidade = ativo && item.opacity !== false;
    const extensao = this.resolverExtensao(item);
    const mostrarExtensao = ativo && Boolean(extensao);

    const timelineEl = document.getElementById('timeline');
    const tlMin = timelineEl ? parseInt(timelineEl.min, 10) || 1820 : 1820;
    const tlMax = timelineEl ? parseInt(timelineEl.max, 10) || 2025 : 2025;
    const mostrarTimeline =
        ativo && Boolean(timelineEl) && typeof ano === 'number' && ano >= tlMin && ano <= tlMax;

    let slider = null;
    let opVal = null;

    if (mostrarOpacidade || mostrarExtensao || mostrarTimeline || fichaAberta) {
      const more = document.createElement('div');
      more.className = 'ma-more';

      if (mostrarOpacidade) {
        const ctrl = document.createElement('div');
        ctrl.className = 'ma-ctrl';

        const lbl = document.createElement('span');
        lbl.textContent = 'Opacidade';

        const pctAtual = Math.round((item.layer.getOpacity() ?? 1) * 100);

        slider = document.createElement('input');
        slider.type = 'range';
        slider.min = '0';
        slider.max = '100';
        slider.step = '1';
        slider.value = String(pctAtual);
        slider.className = 'ma-range';
        slider.setAttribute('aria-label', `Opacidade de ${titulo}`);

        opVal = document.createElement('span');
        opVal.className = 'ma-op-val';
        opVal.textContent = `${pctAtual}%`;

        slider.addEventListener('input', () => {
          const val = parseInt(slider.value, 10);
          item.layer.setOpacity(val / 100);
          opVal.textContent = `${val}%`;
        });

        ctrl.appendChild(lbl);
        ctrl.appendChild(slider);
        ctrl.appendChild(opVal);
        more.appendChild(ctrl);
      }

      if (mostrarExtensao || mostrarTimeline) {
        const btns = document.createElement('div');
        btns.className = 'ma-btns';

        if (mostrarExtensao) {
          const btnZoom = document.createElement('button');
          btnZoom.type = 'button';
          btnZoom.className = 'ma-btn-extent';
          btnZoom.innerHTML =
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M3.05,13H1V11H3.05C3.5,6.83 6.83,3.5 11,3.05V1H13V3.05C17.17,3.5 20.5,6.83 20.95,11H23V13H20.95C20.5,17.17 17.17,20.5 13,20.95V23H11V20.95C6.83,20.5 3.5,17.17 3.05,13M12,5A7,7 0 0,0 5,12A7,7 0 0,0 12,19A7,7 0 0,0 19,12A7,7 0 0,0 12,5Z"/></svg><span>Ir para a extensão</span>';
          btnZoom.addEventListener('click', () => {
            const ext = this.resolverExtensao(item);
            if (!ext) return;
            const tlContainer = document.getElementById('timeline-container');
            const bottomPad = (tlContainer ? tlContainer.offsetHeight : 180) + 24;
            this.map.getView().fit(ext, {
              padding: [40, 40, bottomPad, 40],
              duration: 550,
              maxZoom: 16
            });
          });
          btns.appendChild(btnZoom);
        }

        if (mostrarTimeline) {
          const btnAno = document.createElement('button');
          btnAno.type = 'button';
          btnAno.className = 'ma-btn-extent';
          btnAno.innerHTML =
              `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5,8H12V13L16.28,15.54L17,14.33L13.5,12.25V8M13,3A9,9 0 0,0 4,12H1L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3"/></svg><span>Ir para ${ano} na timeline</span>`;
          btnAno.addEventListener('click', () => {
            const tl = document.getElementById('timeline');
            if (!tl) return;
            tl.value = String(ano);
            tl.dispatchEvent(new Event('input', { bubbles: true }));
            tl.dispatchEvent(new Event('change', { bubbles: true }));
          });
          btns.appendChild(btnAno);
        }

        more.appendChild(btns);
      }

      if (fichaAberta) {
        more.appendChild(this.renderFicha(item, cat));
      }

      row.appendChild(more);
    }

    this.controlsByKey[item.key] = { row, sw, badge, slider, opVal };
    return row;
  }

  resolverExtensao(item) {
    if (Array.isArray(item.extent) && item.extent.length === 4) {
      return item.extent;
    }
    const source = item.layer && item.layer.getSource ? item.layer.getSource() : null;
    if (source && typeof source.getExtent === 'function') {
      const ext = source.getExtent();
      if (ext && ext.every(Number.isFinite) && ext[0] < ext[2] && ext[1] < ext[3]) {
        return ext;
      }
    }
    return null;
  }

  renderFicha(item, cat) {
    const dl = document.createElement('dl');
    dl.className = 'ma-fic';

    const addCampo = (rotulo, valor, isPlaceholder = false, href = null) => {
      const dt = document.createElement('dt');
      dt.textContent = rotulo;

      const dd = document.createElement('dd');
      if (isPlaceholder) {
        dd.className = 'ph';
        dd.textContent = valor;
      } else if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = valor;
        dd.appendChild(a);
      } else {
        dd.textContent = valor;
      }

      dl.appendChild(dt);
      dl.appendChild(dd);
    };

    if (item.meta && !cat) {
      Object.entries(item.meta).forEach(([k, v]) => {
        addCampo(k, v || 'A preencher', !v);
      });
      return dl;
    }

    const tituloOrig = (cat && cat.titulo) || item.label;
    const dataTxt = (cat && (cat.data || (cat.ano ? String(cat.ano) : ''))) || (item.ano ? String(item.ano) : '');
    const autoria = (cat && cat.autor) || item.autor || '';
    const editor = (cat && cat.editor) || '';
    const escala = (cat && cat.escala) || item.escala || '';
    const acervo = (cat && cat.acervo) || item.fonte || '';
    const cota = (cat && cat.cota) || '';
    const link = (cat && cat.link) || item.link || '';
    const dimensoes = (cat && cat.dimensoes) || '';
    const descricao = (cat && cat.descricao) || '';

    addCampo('Título original', tituloOrig || 'A preencher', !tituloOrig);
    addCampo('Ano / Data', dataTxt || 'A preencher', !dataTxt);
    addCampo('Autoria', autoria || 'A preencher', !autoria);
    if (editor && editor !== autoria) {
      addCampo('Editor / Órgão', editor);
    }
    addCampo('Escala', escala || 'A preencher', !escala);

    const acervoTexto = [acervo, cota ? `Cota: ${cota}` : ''].filter(Boolean).join(' — ');
    if (link) {
      addCampo('Acervo / fonte', acervoTexto || 'Acessar catálogo', false, link);
    } else {
      addCampo('Acervo / fonte', acervoTexto || 'A preencher com link do catálogo', !acervoTexto);
    }

    if (dimensoes) {
      addCampo('Dimensões', dimensoes);
    }

    const g = item.georref || {};
    const georrefPartes = [
      g.src || 'EPSG:3857',
      g.pontos ? `${g.pontos} GCPs` : null,
      g.rmse ? `RMSE ${g.rmse}` : null
    ].filter(Boolean);
    const temGeorrefDetalhado = Boolean(g.pontos || g.rmse || g.nota);
    addCampo(
        'Georreferenciamento',
        g.nota || (temGeorrefDetalhado ? georrefPartes.join(' · ') : 'EPSG:3857 · nº de pontos e RMSE a preencher'),
        !temGeorrefDetalhado
    );

    if (descricao) {
      addCampo('Observações', descricao);
    }

    addCampo('Licença', item.licenca || 'A preencher', !item.licenca);

    return dl;
  }

  setActive(key, ativo) {
    const ctrl = this.controlsByKey[key];
    if (!ctrl) return;
    ctrl.sw.classList.toggle('on', ativo);
    ctrl.sw.setAttribute('aria-checked', String(ativo));
    ctrl.row.classList.toggle('on', ativo);
    this.render();
  }

  syncOpacity(key) {
    const ctrl = this.controlsByKey[key];
    if (!ctrl || !ctrl.slider || !ctrl.opVal) return;
    for (const tab of this.tabs) {
      const found = tab.items.find((it) => it.key === key);
      if (found) {
        const pct = Math.round((found.layer.getOpacity() ?? 1) * 100);
        ctrl.slider.value = String(pct);
        ctrl.opVal.textContent = `${pct}%`;
        break;
      }
    }
  }
}

window.LayerManager = LayerManager;