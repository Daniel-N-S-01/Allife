import { FichaCalculator } from './fichaTecnicaModel.js';

const STORAGE_KEY = 'allife_fichas_tecnicas';

const state = {
    fichas: [],
    currentFicha: { id: null, ingredientes: [], rendimento: 1 },
    isEditing: false
};

const UI = {
    elements: {
        listView: document.getElementById('listView'),
        formView: document.getElementById('formView'),
        tbodyFichas: document.getElementById('tbodyFichas'),
        tbodyIngredientes: document.getElementById('tbodyIngredientes'),
        formFicha: document.getElementById('formFicha'),
        searchAlimento: document.getElementById('searchAlimento'),
        searchResults: document.getElementById('search-results'),
        
        // Elementos de Resumo
        totalCusto: document.getElementById('totalCusto'),
        totalCustoPorcao: document.getElementById('totalCustoPorcao'),
        totalKcal: document.getElementById('totalKcal'),
        totalProteinas: document.getElementById('totalProteinas'),
        totalCarboidratos: document.getElementById('totalCarboidratos'),
        totalGorduras: document.getElementById('totalGorduras'),
        totalFibras: document.getElementById('totalFibras')
    }
};

// --- NAVEGAÇÃO DE TELAS ---
UI.toggleView = (view) => {
    const isList = view === 'list';
    UI.elements.listView.classList.toggle('hidden', !isList);
    UI.elements.formView.classList.toggle('hidden', isList);
    
    document.getElementById('btnListView').classList.toggle('active', isList);
    document.getElementById('btnCreateView').classList.toggle('active', !isList);

    if (isList) UI.renderFichasList();
};

// --- MANIPULAÇÃO DE INGREDIENTES ---
UI.addIngredientRow = (alimentoAPI = null) => {
    const isManual = !alimentoAPI;
    
    const macrosBase = isManual ? 
        { calorias: 0, proteinas: 0, carboidratos: 0, gorduras: 0, fibras: 0 } : 
        alimentoAPI.macronutrientes;

    const nomeBase = isManual ? '' : `${alimentoAPI.nome} ${alimentoAPI.marca ? `(${alimentoAPI.marca})` : ''}`;

    const novoItem = {
        id: isManual ? `manual_${Date.now()}` : alimentoAPI.food_id,
        nome: nomeBase,
        isManual: isManual,
        pb: isManual ? 0 : 100,
        fc: 1,
        custoKg: 0,
        macros100g: macrosBase, // Guarda os valores base por 100g vindos da API
        pl: 0, custo: 0, kcal: 0, proteinas: 0, carboidratos: 0, gorduras: 0, fibras: 0
    };

    Object.assign(novoItem, FichaCalculator.calculateIngredient(novoItem.pb, novoItem.fc, novoItem.custoKg, novoItem.macros100g));
    state.currentFicha.ingredientes.push(novoItem);
    UI.renderIngredientesTable();

    if (isManual) {
        const lastRow = UI.elements.tbodyIngredientes.lastElementChild;
        if (lastRow) {
            const inputNome = lastRow.querySelector('input[type="text"]');
            if (inputNome) inputNome.focus();
        }
    }
};

UI.updateIngredient = (index, field, value) => {
    const item = state.currentFicha.ingredientes[index];
    if (!item) return;

    item[field] = field === 'nome' ? value : parseFloat(value) || 0;

    const calcs = FichaCalculator.calculateIngredient(item.pb, item.fc, item.custoKg, item.macros100g);
    Object.assign(item, calcs);

    // Atualiza a linha do DOM específica para alta performance
    const row = UI.elements.tbodyIngredientes.rows[index];
    if (row) {
        row.cells[3].textContent = `${item.pl}g`;
        row.cells[5].textContent = `${Math.round(item.kcal)}`;
        row.cells[6].textContent = `${item.proteinas.toFixed(1)}`;
        row.cells[7].textContent = `${item.carboidratos.toFixed(1)}`;
        row.cells[8].textContent = `${item.gorduras.toFixed(1)}`;
        row.cells[9].textContent = `${item.fibras.toFixed(1)}`;
    }
    UI.updateSummary();
};

// --- RENDERIZADORES DE TABELA ---
UI.renderFichasList = () => {
    const tbody = UI.elements.tbodyFichas;
    if (!tbody) return;
    tbody.innerHTML = '';

    if (state.fichas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 30px; color:#6b7280;">Nenhuma ficha cadastrada.</td></tr>';
        return;
    }

    state.fichas.forEach(ficha => {
        const totals = FichaCalculator.calculateTotals(ficha.ingredientes, ficha.rendimento);
        const tr = document.createElement('tr');
        
        tr.innerHTML = `
            <td><strong>${ficha.nome}</strong></td>
            <td><span class="badge">${ficha.categoria}</span></td>
            <td>R$ ${totals.custoPorcao.toFixed(2)}</td>
            <td>${Math.round(totals.totalKcal)} kcal</td>
            <td>
                <div style="display: flex; gap: 8px;">
                    <button class="nav-btn" style="padding: 4px 8px;" onclick="UI.editFicha('${ficha.id}')">✏️ Editar</button>
                    <button class="btn-delete" onclick="UI.deleteFicha('${ficha.id}')">🗑️</button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

UI.renderIngredientesTable = () => {
    UI.elements.tbodyIngredientes.innerHTML = '';
    state.currentFicha.ingredientes.forEach((item, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.isManual ? `<input type="text" value="${item.nome}" oninput="UI.updateIngredient(${index}, 'nome', this.value)">` : `<strong>${item.nome}</strong><br><small style="color: #6b7280; font-size: 0.75rem;">Base: ${item.macros100g.calorias} kcal/100g</small>`}</td>
            <td style="width: 80px;"><input type="number" value="${item.pb}" oninput="UI.updateIngredient(${index}, 'pb', this.value)"></td>
            <td style="width: 80px;"><input type="number" value="${item.fc}" step="0.01" oninput="UI.updateIngredient(${index}, 'fc', this.value)"></td>
            <td>${item.pl}g</td>
            <td style="width: 100px;"><input type="number" value="${item.custoKg}" step="0.01" oninput="UI.updateIngredient(${index}, 'custoKg', this.value)" placeholder="R$"></td>
            <td>${Math.round(item.kcal)}</td>
            <td>${item.proteinas.toFixed(1)}</td>
            <td>${item.carboidratos.toFixed(1)}</td>
            <td>${item.gorduras.toFixed(1)}</td>
            <td>${item.fibras.toFixed(1)}</td>
            <td><button type="button" class="btn-danger" style="padding: 4px 8px;" onclick="UI.removeIngredient(${index})">X</button></td>
        `;
        UI.elements.tbodyIngredientes.appendChild(tr);
    });
    UI.updateSummary();
};

UI.updateSummary = () => {
    const rendimento = parseInt(document.getElementById('rendimento').value) || 1;
    const totals = FichaCalculator.calculateTotals(state.currentFicha.ingredientes, rendimento);
    
    UI.elements.totalCusto.textContent = `R$ ${totals.totalCusto.toFixed(2)}`;
    UI.elements.totalCustoPorcao.textContent = `R$ ${totals.custoPorcao.toFixed(2)}`;
    UI.elements.totalKcal.textContent = `${Math.round(totals.totalKcal)} kcal`;
    UI.elements.totalProteinas.textContent = `${totals.totalProteinas.toFixed(1)} g`;
    UI.elements.totalCarboidratos.textContent = `${totals.totalCarboidratos.toFixed(1)} g`;
    UI.elements.totalGorduras.textContent = `${totals.totalGorduras.toFixed(1)} g`;
    UI.elements.totalFibras.textContent = `${totals.totalFibras.toFixed(1)} g`;
};

// --- INTEGRAÇÃO COM A API FATSECRET (PYTHON) ---
let timeoutBusca = null;

function setupAPIIntegration() {
    UI.elements.searchAlimento.oninput = (e) => {
        clearTimeout(timeoutBusca);
        const term = e.target.value.trim();
        
        if (term.length < 3) {
            UI.elements.searchResults.classList.add('hidden');
            return;
        }

        timeoutBusca = setTimeout(async () => {
            try {
                UI.elements.searchResults.innerHTML = '<div class="result-item" style="color: #6b7280;">Buscando na base de dados...</div>';
                UI.elements.searchResults.classList.remove('hidden');

                const response = await fetch(`http://localhost:8080/?food=${encodeURIComponent(term)}`);
                
                if (!response.ok) throw new Error('Erro na comunicação com a API.');

                const alimentoAPI = await response.json();

                if (alimentoAPI.erro) throw new Error(alimentoAPI.erro);

                UI.elements.searchResults.innerHTML = `
                    <div class="result-item" data-api='${JSON.stringify(alimentoAPI)}'>
                        <strong>${alimentoAPI.nome}</strong> ${alimentoAPI.marca ? `(${alimentoAPI.marca})` : ''}
                        <small>${alimentoAPI.porcao.descricao}</small>
                    </div>
                `;

            } catch (error) {
                UI.elements.searchResults.innerHTML = `<div class="result-item" style="color: var(--danger);">${error.message}</div>`;
            }
        }, 600); 
    };

    UI.elements.searchResults.onclick = (e) => {
        const resultItem = e.target.closest('.result-item');
        if (resultItem && resultItem.dataset.api) {
            const alimentoAPI = JSON.parse(resultItem.dataset.api);
            UI.addIngredientRow(alimentoAPI);
            
            UI.elements.searchAlimento.value = '';
            UI.elements.searchResults.classList.add('hidden');
        }
    };
}

// --- INTERCEPTADORES E EVENTOS BÁSICOS ---
function setupEventListeners() {
    document.getElementById('btnListView').onclick = () => UI.toggleView('list');
    
    document.getElementById('btnCreateView').onclick = () => {
        state.isEditing = false;
        state.currentFicha = { id: Date.now().toString(), ingredientes: [], rendimento: 1 };
        UI.elements.formFicha.reset();
        UI.renderIngredientesTable();
        UI.toggleView('form');
    };
    
    document.getElementById('btnCancel').onclick = () => UI.toggleView('list');
    document.getElementById('btnManualIngrediente').onclick = () => UI.addIngredientRow(null);
    document.getElementById('rendimento').oninput = () => UI.updateSummary();

    UI.elements.formFicha.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
            const elements = Array.from(UI.elements.formFicha.querySelectorAll('input:not([readonly]), select, textarea, button:not([type="button"])'));
            const next = elements[elements.indexOf(e.target) + 1];
            if (next) next.focus();
        }
    });

    UI.elements.formFicha.onsubmit = (e) => {
        e.preventDefault();
        
        const fichaDados = {
            id: state.isEditing ? state.currentFicha.id : Date.now().toString(),
            nome: document.getElementById('nome').value,
            categoria: document.getElementById('categoria').value,
            rendimento: parseInt(document.getElementById('rendimento').value) || 1,
            preparo: document.getElementById('preparo').value,
            equipamentos: document.getElementById('equipamentos').value,
            ingredientes: [...state.currentFicha.ingredientes],
            totais: FichaCalculator.calculateTotals(state.currentFicha.ingredientes, document.getElementById('rendimento').value)
        };

        if (state.isEditing) {
            const index = state.fichas.findIndex(f => f.id === fichaDados.id);
            if (index !== -1) state.fichas[index] = fichaDados;
        } else {
            state.fichas.push(fichaDados);
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.fichas));
        state.isEditing = false;
        UI.toggleView('list');
    };
}

// Globalização para chamadas inline do HTML
window.UI = UI;

window.UI.removeIngredient = (index) => {
    state.currentFicha.ingredientes.splice(index, 1);
    UI.renderIngredientesTable();
};

window.UI.editFicha = (id) => {
    const ficha = state.fichas.find(f => f.id === id);
    if (!ficha) return;
    
    state.isEditing = true;
    state.currentFicha = JSON.parse(JSON.stringify(ficha));
    
    document.getElementById('nome').value = ficha.nome;
    document.getElementById('categoria').value = ficha.categoria;
    document.getElementById('rendimento').value = ficha.rendimento;
    document.getElementById('preparo').value = ficha.preparo;
    document.getElementById('equipamentos').value = ficha.equipamentos;
    
    UI.renderIngredientesTable();
    UI.toggleView('form');
};

window.UI.deleteFicha = (id) => {
    const ficha = state.fichas.find(f => f.id === id);
    if (!ficha) return;

    if (confirm(`Remover definitivamente a preparação: "${ficha.nome}"?`)) {
        state.fichas = state.fichas.filter(f => f.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.fichas));
        UI.renderFichasList();
    }
};

// Inicialização da Aplicação
document.addEventListener('DOMContentLoaded', () => {
    const salvas = localStorage.getItem(STORAGE_KEY);
    if (salvas) {
        state.fichas = JSON.parse(salvas);
    }
    
    setupEventListeners();
    setupAPIIntegration();
    UI.toggleView('list');
});