/**
 * PopupManager - Gerenciador de popups para o mapa histórico de Niterói
 * Usa ol.Overlay para manter o popup ancorado à feição durante pan e zoom.
 */
class PopupManager {
  constructor(map, logradourosLayer, edifLayer) {
    this.map = map;
    this.logradourosLayer = logradourosLayer;
    this.edifLayer = edifLayer;
    this.popup = null;
    this.contentEl = null;
    this.overlay = null;
    this.init();
  }

  init() {
    this.addPopupStyles();
    this.createPopupOverlay();
    this.attachEventListeners();
  }

  createPopupOverlay() {
    let existingPopup = document.getElementById('popup');
    if (existingPopup) {
      existingPopup.remove();
    }

    this.popup = document.createElement('div');
    this.popup.id = 'popup';
    this.popup.className = 'ol-popup';

    const closer = document.createElement('button');
    closer.type = 'button';
    closer.className = 'ol-popup-closer';
    closer.setAttribute('aria-label', 'Fechar popup');
    closer.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hidePopup();
    });

    this.contentEl = document.createElement('div');
    this.contentEl.className = 'ol-popup-content';

    this.popup.appendChild(closer);
    this.popup.appendChild(this.contentEl);

    this.overlay = new ol.Overlay({
      element: this.popup,
      positioning: 'bottom-center',
      offset: [0, -12],
      stopEvent: true,
      autoPan: {
        animation: {
          duration: 250
        },
        margin: 40
      }
    });

    this.map.addOverlay(this.overlay);
  }

  attachEventListeners() {
    // Clique no mapa: abre popup da feição ou fecha se clicar no vazio
    this.map.on('singleclick', (evt) => {
      this.handleMapClick(evt);
    });

    // Evento disparado pelo SearchManager ao selecionar um resultado
    this.map.on('open-feature-popup', (evt) => {
      if (evt.feature && evt.coordinate) {
        this.openFeature(evt.feature, evt.coordinate);
      }
    });

    // Cursor de clique ao passar sobre ruas ou edifícios (sem fechar popups abertos)
    this.map.on('pointermove', (evt) => {
      if (evt.dragging) return;
      const hit = this.map.hasFeatureAtPixel(evt.pixel, {
        layerFilter: (layer) => layer === this.logradourosLayer || layer === this.edifLayer
      });
      const target = this.map.getTargetElement();
      if (target) {
        target.style.cursor = hit ? 'pointer' : '';
      }
    });

    // Fecha o popup ao pressionar Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.hidePopup();
      }
    });
  }

  handleMapClick(evt) {
    const feature = this.map.forEachFeatureAtPixel(
      evt.pixel,
      (f) => f,
      {
        layerFilter: (layer) => layer === this.logradourosLayer || layer === this.edifLayer
      }
    );

    if (feature) {
      this.openFeature(feature, evt.coordinate);
    } else {
      this.hidePopup();
    }
  }

  openFeature(feature, coordinate) {
    const props = feature.getProperties();
    if (this.isLogradouro(props) || this.isEdificio(props)) {
      this.contentEl.innerHTML = this.generatePopupContent(feature);
      this.overlay.setPosition(coordinate);
    } else {
      this.hidePopup();
    }
  }

  generatePopupContent(feature) {
    const props = feature.getProperties();

    if (this.isLogradouro(props)) {
      return this.createLogradouroTemplate(props);
    } else if (this.isEdificio(props)) {
      return this.createEdificioTemplate(props);
    } else if (this.isAreaUrbana(props)) {
      return this.createAreaUrbanaTemplate(props);
    } else {
      return this.createGenericTemplate(props);
    }
  }

  isLogradouro(props) {
    return Boolean(props.nome_compl || props.nome_pop);
  }

  isEdificio(props) {
    return (props.Tipo && props.Tipo !== null) ||
           (props.tipo && props.tipo !== null) ||
           (props.categoria && props.categoria !== null) ||
           (props.Nome && (props.tipo || props.categoria)) ||
           (props.Bairro && props.data_abert && props.data_abert !== null);
  }

  isAreaUrbana(props) {
    return Boolean(props.area || props.bairro);
  }

  createLogradouroTemplate(props) {
    let html = '<div class="popup-logradouro">';

    if (props.nome_compl) {
      html += `<div class="popup-title">${props.nome_compl}</div>`;
    }

    if (props.nome_pop && props.nome_pop !== '-') {
      html += `<div class="popup-subtitle"><em>(${props.nome_pop})</em></div>`;
    }

    if (props.no_ant && props.no_ant !== '-') {
      html += `<div class="popup-info">📜 Nome anterior: ${props.no_ant}</div>`;
    }

    if (props.bairro_esq) {
      html += `<div class="popup-info">📍 Bairro: ${props.bairro_esq}</div>`;
    }

    if (props.data_abert) {
      const dataFormatada = this.formatarData(props.data_abert);
      html += `<div class="popup-info">📅 Abertura: ${dataFormatada}</div>`;
    }

    if (props.legislacao && props.legislacao !== '-') {
      html += `<div class="popup-info">🏛️ Legislação: ${props.legislacao}</div>`;
    }

    html += '</div>';
    return html;
  }

  createEdificioTemplate(props) {
    let html = '<div class="popup-edificio">';

    if (props.Nome && props.Nome !== null) {
      html += `<div class="popup-title">${props.Nome}</div>`;
    } else if (props.Tipo && props.Tipo !== null) {
      html += `<div class="popup-title">${props.Tipo}</div>`;
    } else {
      html += '<div class="popup-title">Edifício Histórico</div>';
    }

    if (props.Tipo && props.Tipo !== null && props.Nome) {
      html += `<div class="popup-info">🏢 Tipo: ${props.Tipo}</div>`;
    } else if (props.tipo && props.tipo !== null) {
      html += `<div class="popup-info">🏢 Tipo: ${props.tipo}</div>`;
    }

    if (props.Bairro && props.Bairro !== null) {
      html += `<div class="popup-info">📍 Bairro: ${props.Bairro}</div>`;
    }

    if (props.Endereço && props.Endereço !== null) {
      html += `<div class="popup-info">🏠 Endereço: ${props.Endereço}</div>`;
    }

    if (props.data_abert && props.data_abert !== null) {
      const dataFormatada = this.formatarData(props.data_abert);
      html += `<div class="popup-info">📅 Construção: ${dataFormatada}</div>`;
    }

    if (props.Fonte && props.Fonte !== null) {
      html += `<div class="popup-info">📚 Fonte: ${props.Fonte}</div>`;
    }

    html += '</div>';
    return html;
  }

  createAreaUrbanaTemplate(props) {
    let html = '<div class="popup-area">';

    if (props.nome || props.Nome) {
      html += `<div class="popup-title">${props.nome || props.Nome}</div>`;
    }

    if (props.bairro) {
      html += `<div class="popup-info">📍 ${props.bairro}</div>`;
    }

    html += '</div>';
    return html;
  }

  createGenericTemplate(props) {
    let html = '<div class="popup-generic">';

    if (props.Nome || props.nome) {
      html += `<div class="popup-title">${props.Nome || props.nome}</div>`;
    } else {
      html += '<div class="popup-title">Informação do Mapa</div>';
    }

    html += '</div>';
    return html;
  }

  formatarData(dataString) {
    if (!dataString) return '';

    if (dataString.length === 4) {
      return dataString;
    }

    try {
      const data = new Date(dataString);
      if (!isNaN(data.getTime())) {
        return data.toLocaleDateString('pt-BR');
      }
    } catch (e) {
      // Retorna original se falhar
    }

    return dataString;
  }

  hidePopup() {
    if (this.overlay) {
      this.overlay.setPosition(undefined);
    }
  }

  addPopupStyles() {
    if (!document.getElementById('popup-styles')) {
      const style = document.createElement('style');
      style.id = 'popup-styles';
      style.textContent = `
        #popup.ol-popup {
          position: relative;
          left: auto;
          bottom: auto;
          min-width: 210px;
          max-width: 300px;
          padding: 12px 28px 12px 14px;
        }

        #popup.ol-popup:after,
        #popup.ol-popup:before {
          left: 50%;
        }

        .ol-popup-content {
          max-height: 220px;
          overflow-y: auto;
          word-wrap: break-word;
        }

        .ol-popup-closer {
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 0;
        }

        .popup-title {
          font-weight: bold;
          font-size: 15px;
          color: var(--primary-color, #732a0f);
          margin-bottom: 6px;
          border-bottom: 1px solid #e6dcd0;
          padding-bottom: 4px;
        }

        .popup-subtitle {
          font-size: 13px;
          color: #6b584c;
          margin-bottom: 6px;
        }

        .popup-info {
          font-size: 13px;
          color: #3a231c;
          margin-bottom: 4px;
          line-height: 1.4;
        }

        .popup-info:last-child {
          margin-bottom: 0;
        }
          [data-theme="dark"] .popup-title {
          color: #e8957b;
          border-bottom-color: #38302a;
        }

        [data-theme="dark"] .popup-subtitle {
          color: #a89f96;
        }

        [data-theme="dark"] .popup-info {
          color: #e6dfd8;
        }
      `;
      document.head.appendChild(style);
    }
  }
}

window.PopupManager = PopupManager;