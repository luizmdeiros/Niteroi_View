/**
 * LayerManager - Painel de camadas com sub-abas, embutido na timeline.
 *
 * Uso:
 * new LayerManager(map, 'layers-list-container', [
 *   { key: 'vetoriais', label: 'Vetoriais', items: [ ...camadas... ] },
 *   { key: 'mapas-antigos', label: 'Mapas antigos', items: [] },
 *   { key: 'imagens-aereas', label: 'Imagens aéreas', items: [] }
 * ]);
 *
 * Cada item dentro de "items":
 * {
 *   key: 'satellite',
 *   label: 'Satélite',
 *   layer: googleSatellite,
 *   opacity: false,               // true = mostra slider de opacidade
 *   onToggle: function(ativo) {}  // opcional
 * }
 *
 * Uma aba com "items: []" mostra uma mensagem de placeholder em vez da lista.
 */
class LayerManager {
  constructor(map, containerId, tabs) {
    this.map = map;
    this.tabs = tabs;
    this.container = document.getElementById(containerId);
    this.checkboxes = {}; // key do item -> { checkbox, pill }
    this.tabActiva = tabs.length > 0 ? tabs[0].key : null;
    this.render();
  }

  render() {
    this.container.innerHTML = '';

    // Barra de sub-abas
    const nav = document.createElement('div');
    nav.className = 'layers-subtabs';

    this.tabs.forEach((tab) => {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'layers-subtab' + (tab.key === this.tabActiva ? ' active' : '');
      botao.textContent = tab.label;
      botao.addEventListener('click', () => {
        this.tabActiva = tab.key;
        this.render();
      });
      nav.appendChild(botao);
    });

    this.container.appendChild(nav);

    // Conteúdo da aba ativa
    const conteudo = document.createElement('div');
    conteudo.className = 'layers-subtab-content';

    const tabAtual = this.tabs.find((t) => t.key === this.tabActiva);

    if (!tabAtual || tabAtual.items.length === 0) {
      const vazio = document.createElement('div');
      vazio.className = 'layers-empty-state';
      vazio.textContent = 'Nenhuma camada configurada nesta categoria ainda.';
      conteudo.appendChild(vazio);
    } else {
      this.checkboxes = {}; // reseta referências antigas ao re-renderizar
      tabAtual.items.forEach((item) => this.renderItem(item, conteudo));
    }

    this.container.appendChild(conteudo);
  }

  renderItem(item, conteudo) {
    const pill = document.createElement('label');
    pill.className = 'layer-pill';
    pill.setAttribute('for', 'layer-check-' + item.key);

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = 'layer-check-' + item.key;
    checkbox.checked = item.layer.getVisible();
    checkbox.className = 'layer-pill-checkbox';

    var slider = null;

    checkbox.addEventListener('change', () => {
      item.layer.setVisible(checkbox.checked);
      pill.classList.toggle('active', checkbox.checked);
      if (item.opacity && slider) {
        slider.disabled = !checkbox.checked;
      }
      if (typeof item.onToggle === 'function') {
        item.onToggle(checkbox.checked);
      }
    });

    const texto = document.createElement('span');
    texto.textContent = item.label;

    pill.appendChild(texto);
    pill.appendChild(checkbox);
    if (checkbox.checked) pill.classList.add('active');

    conteudo.appendChild(pill);
    this.checkboxes[item.key] = { checkbox, pill };

    if (item.opacity) {
      slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '1';
      slider.step = '0.05';
      slider.value = item.layer.getOpacity();
      slider.className = 'layer-pill-opacity';
      slider.disabled = !checkbox.checked;
      slider.addEventListener('input', () => {
        item.layer.setOpacity(parseFloat(slider.value));
      });
      conteudo.appendChild(slider);
    }
  }

  // Sincroniza o estado de um item a partir de um controle externo
  // (ex: o botão-atalho de Satélite fora do painel). Só funciona se o
  // item pertencer à aba atualmente ativa (já que os outros não estão no DOM);
  // por isso mantemos "checkboxes" sempre coerente com a aba renderizada.
  setActive(key, ativo) {
    const item = this.checkboxes[key];
    if (!item) return;
    item.checkbox.checked = ativo;
    item.pill.classList.toggle('active', ativo);
  }
}

window.LayerManager = LayerManager;
