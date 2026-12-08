/**
 * SearchManager - Gerenciador de busca para o mapa histórico de Niterói
 * Responsável por buscar e filtrar elementos no mapa (edifícios históricos e logradouros)
 */
class SearchManager {
  constructor(map, logradourosLayer, edifLayer) {
    this.map = map;
    this.logradourosLayer = logradourosLayer;
    this.edifLayer = edifLayer;
    this.searchResults = [];
    this.searchResultsContainer = null;
    this.searchInput = null;
    this.init();
  }

  /**
   * Inicializa o gerenciador de busca
   */
  init() {
    this.createSearchInterface();
    this.attachEventListeners();
  }

  /**
   * Cria a interface de busca
   */
  createSearchInterface() {
    // Cria o container de busca
    const searchContainer = document.createElement('div');
    searchContainer.id = 'search-container';
    searchContainer.className = 'search-container collapsed';
    
    // Cria o campo de busca
    const searchForm = document.createElement('div');
    searchForm.className = 'search-form';
    
    // Input de busca
    this.searchInput = document.createElement('input');
    this.searchInput.type = 'text';
    this.searchInput.id = 'search-input';
    this.searchInput.placeholder = 'Buscar lugares, edifícios, ruas...';
    
    // Botão de busca
    const searchButton = document.createElement('button');
    searchButton.id = 'search-button';
    searchButton.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';
    
    // Container para resultados
    this.resultsContainer = document.createElement('div');
    this.resultsContainer.id = 'search-results';
    this.resultsContainer.className = 'search-results';
    
    // Adiciona os elementos ao DOM
    searchForm.appendChild(this.searchInput);
    searchForm.appendChild(searchButton);
    searchContainer.appendChild(searchForm);
    searchContainer.appendChild(this.resultsContainer);
    
    // Adiciona ao mapa
    document.getElementById('map').appendChild(searchContainer);
    
    // Adiciona estilos CSS
    this.addSearchStyles();
  }

  /**
   * Adiciona estilos CSS para a interface de busca
   */
 /**
   * Adiciona estilos CSS para a interface de busca
   */
  addSearchStyles() {
    if (!document.getElementById('search-styles')) {
      const style = document.createElement('style');
      style.id = 'search-styles';
      style.textContent = `
        .search-container {
          position: absolute;
          top: 16px;
          left: 66px;
          z-index: 1000;
          width: 310px;
          max-width: calc(100vw - 84px);
          background: rgba(250, 245, 238, 0.94);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid #e2d3c3;
          border-radius: 12px;
          box-shadow: 0 6px 20px rgba(58, 35, 28, 0.15);
          font-family: var(--font-family-secondary);
          overflow: hidden;
          transition:
            width 0.32s cubic-bezier(0.22, 1, 0.36, 1),
            border-color 0.2s ease,
            box-shadow 0.2s ease;
        }

        .search-container:focus-within {
          border-color: #8a3d28;
          box-shadow: 0 8px 24px rgba(115, 42, 15, 0.2);
        }

        /* Estado recolhido (apenas o botão da lupa) */
        .search-container.collapsed {
          width: 42px;
          height: 42px;
        }

        .search-container.collapsed #search-input {
          width: 0;
          padding: 0;
          opacity: 0;
          pointer-events: none;
        }

        .search-form {
          display: flex;
          align-items: stretch;
          width: 100%;
          height: 42px;
        }

        #search-input {
          flex: 1;
          min-width: 0;
          padding: 0 14px;
          border: none;
          outline: none;
          background: transparent;
          color: #3a231c;
          font-size: 13.5px;
          font-family: var(--font-family-secondary);
          transition: width 0.3s ease, padding 0.3s ease, opacity 0.25s ease;
        }

        #search-input::placeholder {
          color: #8c7b6e;
        }

        #search-button {
          background: var(--primary-color, #732a0f);
          border: none;
          color: #fdf8f4;
          min-width: 42px;
          height: 42px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          outline: none;
          transition: background-color 0.18s ease, transform 0.12s ease;
        }

        #search-button:hover {
          background: #8a3d28;
        }

        #search-button:active {
          transform: scale(0.94);
        }

        #search-button svg {
          width: 19px;
          height: 19px;
          fill: currentColor;
        }

        .search-results {
          max-height: 300px;
          overflow-y: auto;
          display: none;
          background: rgba(255, 253, 250, 0.97);
          border-top: 1px solid #ecdfd2;
          scrollbar-width: thin;
        }

        .search-results.active {
          display: block;
          animation: searchResultsIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }

        @keyframes searchResultsIn {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .search-results-count {
          padding: 7px 14px;
          font-size: 11.5px;
          font-weight: 600;
          color: #7a6a5e;
          background: #f5ebe3;
          border-bottom: 1px solid #ecdfd2;
        }

        .search-results-list {
          list-style: none;
          margin: 0;
          padding: 0;
        }

        .search-result-item {
          padding: 10px 14px;
          border-bottom: 1px solid #f0e6dc;
          cursor: pointer;
          transition: background-color 0.16s ease, padding-left 0.16s ease;
        }

        .search-result-item:last-child {
          border-bottom: none;
        }

        .search-result-item:hover {
          background: #fcf5ef;
          padding-left: 18px;
        }

        .search-result-title {
          font-weight: 700;
          font-size: 13px;
          color: #3a231c;
          margin-bottom: 2px;
        }

        .search-result-info {
          font-size: 11.5px;
          color: #7a6a5e;
          margin-bottom: 5px;
          line-height: 1.35;
        }

        .search-result-type {
          display: inline-block;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.4px;
          color: #8a3d28;
          background: #f5ebe3;
          border: 1px solid #e6d5c8;
          padding: 1px 7px;
          border-radius: 999px;
          text-transform: uppercase;
        }

        .search-no-results {
          padding: 16px 14px;
          text-align: center;
          font-size: 13px;
          font-style: italic;
          color: #8c7b6e;
        }

        /* Tema Escuro — Barra de Busca */
        [data-theme="dark"] .search-container {
          background: rgba(24, 20, 18, 0.94);
          border-color: rgba(255, 255, 255, 0.14);
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
        }

        [data-theme="dark"] .search-container:focus-within {
          border-color: #c96a4e;
        }

        [data-theme="dark"] #search-input {
          color: #f2ede8;
        }

        [data-theme="dark"] #search-input::placeholder {
          color: #9e948b;
        }

        [data-theme="dark"] #search-button {
          background: #9c462e;
          color: #ffffff;
        }

        [data-theme="dark"] #search-button:hover {
          background: #b8563b;
        }

        [data-theme="dark"] .search-results {
          background: rgba(26, 22, 19, 0.98);
          border-top-color: #38302a;
        }

        [data-theme="dark"] .search-results-count {
          background: #2e241f;
          border-bottom-color: #38302a;
          color: #bfb5ac;
        }

        [data-theme="dark"] .search-result-item {
          border-bottom-color: #302823;
        }

        [data-theme="dark"] .search-result-item:hover {
          background: #2e241f;
        }

        [data-theme="dark"] .search-result-title {
          color: #f2ede8;
        }

        [data-theme="dark"] .search-result-info,
        [data-theme="dark"] .search-no-results {
          color: #a89f96;
        }

        [data-theme="dark"] .search-result-type {
          background: #382821;
          border-color: #573b30;
          color: #f0b9a6;
        }

        @media (max-width: 767px) {
          .search-container {
            top: 10px;
            left: 58px;
            width: 260px;
            max-width: calc(100vw - 70px);
          }

          .search-container.collapsed {
            width: 42px;
            height: 42px;
          }
        }
      `;
      document.head.appendChild(style);
    }
  }

  /**
   * Adiciona event listeners
   */
  attachEventListeners() {
    const searchButton = document.getElementById('search-button');
    const searchInput = document.getElementById('search-input');
    const searchContainer = document.getElementById('search-container');
    
    // Evento de clique no botão de busca
    searchButton.addEventListener('click', (e) => {
      // Se a caixa de busca estiver colapsada, expande ela
      if (searchContainer.classList.contains('collapsed')) {
        searchContainer.classList.remove('collapsed');
        searchInput.focus();
        e.preventDefault(); // Evita a busca no primeiro clique
        return;
      }
      
      // Se já estiver expandida, realiza a busca
      this.performSearch();
    });
    
    // Evento de pressionar Enter no campo de busca
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.performSearch();
      }
    });
    
    // Evento de foco no campo de busca (mostra resultados anteriores)
    searchInput.addEventListener('focus', () => {
      if (this.searchResults.length > 0) {
        this.resultsContainer.classList.add('active');
      }
    });
    
    // Evento de clique fora da caixa de busca (colapsa a caixa)
    document.addEventListener('click', (e) => {
      // Verifica se o clique foi fora do container de busca
      if (!searchContainer.contains(e.target)) {
        // Só colapsa se não houver texto no input e não houver resultados ativos
        if (searchInput.value.trim() === '' && !this.resultsContainer.classList.contains('active')) {
          searchContainer.classList.add('collapsed');
        }
      }
    });

    // Evento de clique no mapa (colapsa a caixa de busca)
this.map.on('click', () => {
  document.getElementById('search-container').classList.add('collapsed');
});

    // Evento de limpar o campo de busca (colapsa a caixa se não houver resultados)
    searchInput.addEventListener('input', () => {
      if (searchInput.value.trim() === '' && !this.resultsContainer.classList.contains('active')) {
        // Não colapsa imediatamente para permitir que o usuário digite
      }
    });
  }

  /**
   * Normaliza uma string removendo acentos e convertendo para minúsculas
   */
  normalizeString(str) {
    if (!str) return '';
    return str.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove acentos
      .replace(/[^a-z0-9\s]/g, ' ')    // Substitui caracteres especiais por espaço
      .replace(/\s+/g, ' ')           // Remove espaços múltiplos
      .trim();
  }
  
  /**
   * Verifica se um texto contém todas as palavras da consulta
   * @param {string} text - O texto a ser verificado
   * @param {string} query - A consulta de busca
   * @return {boolean} - Verdadeiro se todas as palavras da consulta estão no texto
   */
  containsAllQueryWords(text, query) {
    if (!text || !query) return false;
    
    const textWords = text.split(' ');
    const queryWords = query.split(' ');
    
    return queryWords.every(queryWord => {
      // Verifica se alguma palavra do texto contém a palavra da consulta
      return textWords.some(textWord => textWord.includes(queryWord));
    });
  }
  
  /**
   * Calcula a pontuação de relevância para um resultado
   * @param {string} text - O texto onde a busca foi encontrada
   * @param {string} query - A consulta de busca
   * @param {string} type - O tipo de resultado (edificio ou logradouro)
   * @return {number} - Pontuação de relevância
   */
  calculateRelevance(text, query, type) {
    if (!text || !query) return 0;
    
    let score = 0;
    const normalizedText = this.normalizeString(text);
    const normalizedQuery = this.normalizeString(query);
    
    // Correspondência exata tem pontuação mais alta
    if (normalizedText === normalizedQuery) {
      score += 100;
    }
    
    // Texto começa com a consulta
    if (normalizedText.startsWith(normalizedQuery)) {
      score += 50;
    }
    
    // Pontuação por palavra da consulta encontrada
    const queryWords = normalizedQuery.split(' ');
    queryWords.forEach(word => {
      if (normalizedText.includes(word)) {
        score += 10;
      }
    });
    
    // Prioriza edifícios sobre logradouros (pode ser invertido se necessário)
    if (type === 'edificio') {
      score += 5;
    }
    
    return score;
  }

  /**
   * Realiza a busca
   */
  performSearch() {
    const query = this.searchInput.value.trim().toLowerCase();
    if (query === '') {
      this.clearResults();
      return;
    }
    
    this.searchResults = [];
    
    // Busca em edifícios históricos
    this.searchInEdificios(query);
    
    // Busca em logradouros
    this.searchInLogradouros(query);
    
    // Exibe resultados
    this.displayResults();
  }

  /**
   * Busca em edifícios históricos
   */
  searchInEdificios(query) {
    const features = this.edifLayer.getSource().getFeatures();
    const normalizedQuery = this.normalizeString(query);
    const queryWords = normalizedQuery.split(' ');
    
    features.forEach(feature => {
      const props = feature.getProperties();
      
      // Normaliza os textos para busca sem acentos e case insensitive
      const nomeNorm = props.Nome ? this.normalizeString(props.Nome) : '';
      const bairroNorm = props.Bairro ? this.normalizeString(props.Bairro) : '';
      const tipoNorm = props.Tipo ? this.normalizeString(props.Tipo) : '';
      const enderecoNorm = props.Endereço ? this.normalizeString(props.Endereço) : '';
      
      // Verifica se alguma propriedade relevante contém o termo de busca
      // ou se contém todas as palavras da consulta
      if (
        nomeNorm.includes(normalizedQuery) ||
        bairroNorm.includes(normalizedQuery) ||
        tipoNorm.includes(normalizedQuery) ||
        enderecoNorm.includes(normalizedQuery) ||
        this.containsAllQueryWords(nomeNorm, normalizedQuery) ||
        this.containsAllQueryWords(enderecoNorm, normalizedQuery)
      ) {
        // Calcula relevância para ordenar resultados
        const relevance = this.calculateRelevance(
          props.Nome || '', 
          query, 
          'edificio'
        );
        
        // Prepara informações adicionais para exibição
        let info = [];
        if (props.Bairro) info.push(props.Bairro);
        if (props.Endereço) info.push(props.Endereço);
        if (props.Tipo && !props.Nome) info.push(props.Tipo);
        
        this.searchResults.push({
          feature: feature,
          title: props.Nome || props.Tipo || 'Edifício Histórico',
          info: info.join(' - '),
          type: 'edificio',
          geometry: feature.getGeometry(),
          relevance: relevance
        });
      }
    });
  }

  /**
   * Busca em logradouros (ruas)
   */
  
  searchInLogradouros(query) {
    const features = this.logradourosLayer.getSource().getFeatures();
    const normalizedQuery = this.normalizeString(query);
    const queryWords = normalizedQuery.split(' ');
    
    features.forEach(feature => {
      const props = feature.getProperties();
      
      // Normaliza os textos para busca sem acentos e case insensitive
      const nomeComplNorm = props.nome_compl ? this.normalizeString(props.nome_compl) : '';
      const nomePopNorm = props.nome_pop ? this.normalizeString(props.nome_pop) : '';
      const noAntNorm = props.no_ant ? this.normalizeString(props.no_ant) : '';
      const bairroEsqNorm = props.bairro_esq ? this.normalizeString(props.bairro_esq) : '';
      const tipoLogradouro = props.tipo ? this.normalizeString(props.tipo) : '';
      
      // Combina nome com tipo de logradouro para busca mais eficiente
      const fullNameNorm = `${tipoLogradouro} ${nomeComplNorm}`.trim();
      
      // Verifica se alguma propriedade relevante contém o termo de busca
      // ou se contém todas as palavras da consulta
      if (
        nomeComplNorm.includes(normalizedQuery) ||
        nomePopNorm.includes(normalizedQuery) ||
        noAntNorm.includes(normalizedQuery) ||
        bairroEsqNorm.includes(normalizedQuery) ||
        fullNameNorm.includes(normalizedQuery) ||
        this.containsAllQueryWords(nomeComplNorm, normalizedQuery) ||
        this.containsAllQueryWords(nomePopNorm, normalizedQuery) ||
        this.containsAllQueryWords(fullNameNorm, normalizedQuery)
      ) {
        // Calcula relevância para ordenar resultados
        const relevance = this.calculateRelevance(
          props.nome_compl || props.nome_pop || '', 
          query, 
          'logradouro'
        );
        
        // Prepara informações adicionais para exibição
        let title = props.nome_compl || props.nome_pop || 'Logradouro';
        if (props.tipo_logra && !title.toLowerCase().includes(props.tipo_logra.toLowerCase())) {
          title = `${props.tipo_logra} ${title}`;
        }
        
        let info = [];
        if (props.bairro_esq) info.push(props.bairro_esq);
        if (props.no_ant && props.no_ant !== props.nome_compl && props.no_ant !== props.nome_pop) {
          info.push(`Antigo: ${props.no_ant}`);
        }
        
        this.searchResults.push({
          feature: feature,
          title: title,
          info: info.join(' - '),
          type: 'logradouro',
          geometry: feature.getGeometry(),
          relevance: relevance
        });
      }
    });
  }

  /**
   * Exibe os resultados da busca
   */
displayResults() {
  this.resultsContainer.innerHTML = '';                // limpa só o DOM
  this.resultsContainer.classList.add('active');

  if (this.searchResults.length === 0) {
    const noResults = document.createElement('div');
    noResults.className = 'search-no-results';
    noResults.textContent = 'Nenhum resultado encontrado';
    this.resultsContainer.appendChild(noResults);
    return;
  }
    
    // Ordena resultados por relevância
    this.searchResults.sort((a, b) => {
      // Se a relevância for igual, mantém a ordem original (edifícios primeiro)
      if (b.relevance === a.relevance) {
        if (a.type === 'edificio' && b.type !== 'edificio') return -1;
        if (a.type !== 'edificio' && b.type === 'edificio') return 1;
        return a.title.localeCompare(b.title);
      }
      return b.relevance - a.relevance;
    });
    
    // Cria lista de resultados
    const resultsList = document.createElement('ul');
    resultsList.className = 'search-results-list';
    
    // Adiciona contador de resultados
    const resultsCount = document.createElement('div');
    resultsCount.className = 'search-results-count';
    resultsCount.textContent = `${this.searchResults.length} resultado(s) encontrado(s)`;
    this.resultsContainer.appendChild(resultsCount);
    
    this.searchResults.forEach((result, index) => {
      const resultItem = document.createElement('li');
      resultItem.className = 'search-result-item';
      resultItem.setAttribute('data-index', index);
      
      const resultTitle = document.createElement('div');
      resultTitle.className = 'search-result-title';
      resultTitle.textContent = result.title;
      
      const resultInfo = document.createElement('div');
      resultInfo.className = 'search-result-info';
      resultInfo.textContent = result.info || '';
      
      const resultType = document.createElement('div');
      resultType.className = 'search-result-type';
      resultType.textContent = result.type === 'edificio' ? 'Edifício' : 'Logradouro';
      
      resultItem.appendChild(resultTitle);
      if (result.info) resultItem.appendChild(resultInfo);
      resultItem.appendChild(resultType);
      
      resultItem.addEventListener('click', () => {
  this.navigateToResult(index);
  document.getElementById('search-container').classList.add('collapsed');
});
      
      resultsList.appendChild(resultItem);
    });
    
    this.resultsContainer.appendChild(resultsList);
  }

  /**
   * Navega até um resultado específico e abre o popup correspondente
   */
  navigateToResult(index) {
    const result = this.searchResults[index];
    if (!result) return;

    const geometry = result.geometry;
    const extent = geometry.getExtent();
    const center = ol.extent.getCenter(extent);
    const anchorCoord = typeof geometry.getClosestPoint === 'function'
      ? geometry.getClosestPoint(center)
      : center;

    // Anima o zoom para o resultado considerando a barra inferior da timeline
    this.map.getView().fit(extent, {
      duration: 850,
      padding: [80, 50, 170, 50],
      maxZoom: 18
    });

    setTimeout(() => {
      this.map.dispatchEvent({
        type: 'open-feature-popup',
        feature: result.feature,
        coordinate: anchorCoord
      });
    }, 900);
  }

  /**
   * Limpa os resultados da busca
   */
clearResults() {
  this.searchResults = [];
  this.resultsContainer.innerHTML = '';
  this.resultsContainer.classList.remove('active');   // <-- ADICIONAR ESTA LINHA
}
} 

// Exporta a classe para uso global
window.SearchManager = SearchManager;