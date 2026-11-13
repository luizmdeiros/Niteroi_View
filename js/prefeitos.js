/**
 * PrefeitosManager - Dados contextuais de população e prefeitos por ano
 *
 * Responsabilidades:
 * 1. Carregar data/prefeitos.json e data/populacao.json de forma assíncrona.
 * 2. Atualizar o card fixo #context-card (canto superior direito do mapa) com a
 *    população mais próxima do ano e o prefeito em exercício, toda vez que a
 *    timeline mudar.
 * 3. Controlar as sub-abas "Fatos" / "Prefeitos" dentro do painel de Fatos
 *    Históricos, e renderizar a ficha detalhada do prefeito ativo na segunda.
 *
 * Schema esperado de data/prefeitos.json (array de objetos):
 * {
 *   "nome": "...", "mandato_inicio": 1942, "mandato_fim": 1945,
 *   "forma_posse": "...", "regime": "...", "vice": "..." | null,
 *   "biografia": "...", "foto": "caminho/para/foto.jpg" | null, "fonte": "..."
 * }
 *
 * Schema esperado de data/populacao.json (array de objetos):
 * { "ano": 1940, "habitantes": 52400, "fonte": "Censo IBGE 1940" }
 */
class PrefeitosManager {
  constructor(timelineElement) {
    this.timeline = timelineElement;
    this.prefeitos = [];
    this.populacao = [];
    this.carregando = true;

    this.yearEl = document.getElementById('context-card-year');
    this.popValorEl = document.getElementById('context-populacao-valor');
    this.popFonteEl = document.getElementById('context-populacao-fonte');
    this.prefValorEl = document.getElementById('context-prefeito-valor');
    this.prefFonteEl = document.getElementById('context-prefeito-fonte');
    this.detalheContainer = document.getElementById('prefeito-detail-container');

    this.initSubtabs();

    this.timeline.addEventListener('input', () => {
      this.atualizar(parseInt(this.timeline.value));
    });

    this.carregarDados();
  }

  async carregarDados() {
    try {
      const [prefeitosResp, populacaoResp] = await Promise.all([
        fetch('data/prefeitos.json'),
        fetch('data/populacao.json')
      ]);
      this.prefeitos = await prefeitosResp.json();
      this.populacao = await populacaoResp.json();
    } catch (err) {
      console.error('[PrefeitosManager] Falha ao carregar prefeitos/população:', err);
      this.prefeitos = [];
      this.populacao = [];
    }
    this.carregando = false;
    this.atualizar(parseInt(this.timeline.value));
  }

  // Mandato é um intervalo fechado: busca o prefeito cujo mandato cobre o ano.
  obterPrefeitoAtivo(ano) {
    return this.prefeitos.find(p => ano >= p.mandato_inicio && ano <= p.mandato_fim) || null;
  }

  // População normalmente só existe em anos de censo: busca o registro mais
  // próximo do ano selecionado, não um intervalo.
  obterPopulacaoMaisProxima(ano) {
    if (this.populacao.length === 0) return null;
    return this.populacao.reduce((maisProximo, atual) => {
      if (!maisProximo) return atual;
      return Math.abs(atual.ano - ano) < Math.abs(maisProximo.ano - ano) ? atual : maisProximo;
    }, null);
  }

  atualizar(ano) {
    if (this.yearEl) this.yearEl.textContent = 'ANO ' + ano;

    if (this.carregando) {
      if (this.popValorEl) this.popValorEl.textContent = 'Carregando...';
      if (this.popFonteEl) this.popFonteEl.textContent = '';
      if (this.prefValorEl) this.prefValorEl.textContent = 'Carregando...';
      if (this.prefFonteEl) this.prefFonteEl.textContent = '';
      return;
    }

    const pop = this.obterPopulacaoMaisProxima(ano);
    if (pop) {
      if (this.popValorEl) this.popValorEl.textContent = pop.habitantes.toLocaleString('pt-BR') + ' hab.';
      if (this.popFonteEl) this.popFonteEl.textContent = pop.fonte || ('censo ' + pop.ano);
    } else {
      if (this.popValorEl) this.popValorEl.textContent = 'Sem dado';
      if (this.popFonteEl) this.popFonteEl.textContent = '';
    }

    const prefeito = this.obterPrefeitoAtivo(ano);
    if (prefeito) {
      if (this.prefValorEl) this.prefValorEl.textContent = prefeito.nome;
      if (this.prefFonteEl) this.prefFonteEl.textContent = 'prefeito ' + prefeito.mandato_inicio + '-' + prefeito.mandato_fim;
    } else {
      if (this.prefValorEl) this.prefValorEl.textContent = 'Sem registro';
      if (this.prefFonteEl) this.prefFonteEl.textContent = '';
    }

    this.renderDetalhePrefeito(prefeito);
  }

  renderDetalhePrefeito(prefeito) {
    if (!this.detalheContainer) return;

    if (!prefeito) {
      this.detalheContainer.innerHTML = '<div class="no-facts"><p>Nenhum prefeito registrado para este ano.</p></div>';
      return;
    }

    const bio = prefeito.biografia || '';
    const precisaTruncar = bio.length > 180;
    const bioCurta = precisaTruncar ? bio.slice(0, 180) + '…' : bio;

    // Estrutura fixa via innerHTML; todo texto vindo dos dados é preenchido
    // depois via textContent (evita problemas de escaping/HTML injection).
    this.detalheContainer.innerHTML = `
      <div class="prefeito-card">
        ${prefeito.foto
          ? `<img src="${prefeito.foto}" alt="" class="prefeito-foto">`
          : `<div class="prefeito-foto prefeito-foto-placeholder"><svg viewBox="0 0 24 24"><path d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z"></path></svg></div>`}
        <div class="prefeito-info">
          <div class="prefeito-header">
            <span class="prefeito-nome"></span>
            ${prefeito.regime ? `<span class="prefeito-regime"></span>` : ''}
          </div>
          <div class="prefeito-mandato"></div>
          <table class="prefeito-tabela">
            <tr><td>Forma de posse</td><td class="prefeito-posse"></td></tr>
            <tr><td>Vice-prefeito</td><td class="prefeito-vice"></td></tr>
          </table>
          ${bio ? `<div class="prefeito-bio"></div>${precisaTruncar ? `<div class="prefeito-bio-toggle">Ler biografia completa</div>` : ''}` : ''}
          ${prefeito.fonte ? `<div class="prefeito-fonte"></div>` : ''}
        </div>
      </div>
    `;

    this.detalheContainer.querySelector('.prefeito-nome').textContent = prefeito.nome || '';
    if (prefeito.regime) {
      this.detalheContainer.querySelector('.prefeito-regime').textContent = prefeito.regime;
    }
    this.detalheContainer.querySelector('.prefeito-mandato').textContent =
      prefeito.mandato_inicio + ' — ' + prefeito.mandato_fim;
    this.detalheContainer.querySelector('.prefeito-posse').textContent = prefeito.forma_posse || '—';
    this.detalheContainer.querySelector('.prefeito-vice').textContent = prefeito.vice || 'Não houve';
    if (prefeito.fonte) {
      this.detalheContainer.querySelector('.prefeito-fonte').textContent = 'Fonte: ' + prefeito.fonte;
    }

    if (bio) {
      const bioEl = this.detalheContainer.querySelector('.prefeito-bio');
      bioEl.textContent = bioCurta;
      const toggle = this.detalheContainer.querySelector('.prefeito-bio-toggle');
      if (toggle) {
        let expandido = false;
        toggle.addEventListener('click', () => {
          expandido = !expandido;
          bioEl.textContent = expandido ? bio : bioCurta;
          toggle.textContent = expandido ? 'Ler menos' : 'Ler biografia completa';
        });
      }
    }
  }

  // Alterna entre as sub-abas "Fatos" e "Prefeitos" dentro do painel.
  initSubtabs() {
    const botoes = document.querySelectorAll('.facts-subtab');
    const conteudos = document.querySelectorAll('.facts-subtab-content');
    botoes.forEach(botao => {
      botao.addEventListener('click', () => {
        botoes.forEach(b => b.classList.remove('active'));
        conteudos.forEach(c => c.classList.remove('active'));
        botao.classList.add('active');
        const alvo = document.getElementById('facts-subtab-' + botao.dataset.subtab);
        if (alvo) alvo.classList.add('active');
      });
    });
  }
}

window.PrefeitosManager = PrefeitosManager;
