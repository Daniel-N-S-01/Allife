import { FoodDatabase, FichaCalculator } from './fichaTecnicaModel.js';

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
        // Resumos
        totalCusto: document.getElementById('totalCusto'),
        totalCustoPorcao: document.getElementById('totalCustoPorcao'),
        totalKcal: document.getElementById('totalKcal')
    }

    
};

// --- FUNÇÕES DE NAVEGAÇÃO E ESTADO ---


/**
 * RENDERIZAÇÃO DA LISTAGEM PRINCIPAL
 * Esta é a função que estava faltando!
 */
UI.renderFichasList = () => {
    const tbody = UI.elements.tbodyFichas;
    if (!tbody) return;

    tbody.innerHTML = '';

    if (state.fichas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Nenhuma ficha cadastrada ainda.</td></tr>';
        return;
    }

    state.fichas.forEach(ficha => {
        const tr = document.createElement('tr');
        
        // Calculamos os totais para exibição na linha
        const totals = FichaCalculator.calculateTotals(ficha.ingredientes, ficha.rendimento);
        
        tr.innerHTML = `
            <td><strong>${ficha.nome}</strong></td>
            <td><span class="badge">${ficha.categoria}</span></td>
            <td>R$ ${totals.custoPorcao.toFixed(2)}</td>
            <td>${Math.round(totals.totalKcal)} kcal</td>
            <td>
                <button class="nav-btn" onclick="UI.editFicha('${ficha.id}')">✏️ Editar</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

// --- LOGICA DE SALVAMENTO ---
// Certifique-se de que o seu onsubmit está atualizado para preencher o array:

UI.elements.formFicha.onsubmit = (e) => {
    e.preventDefault();
    
    const fichaDados = {
        id: state.isEditing ? state.currentFicha.id : Date.now().toString(),
        nome: document.getElementById('nome').value,
        categoria: document.getElementById('categoria').value,
        rendimento: parseInt(document.getElementById('rendimento').value) || 1,
        preparo: document.getElementById('preparo').value,
        equipamentos: document.getElementById('equipamentos').value,
        ingredientes: [...state.currentFicha.ingredientes] // Clonagem profunda para evitar referência
    };

    if (state.isEditing) {
        const index = state.fichas.findIndex(f => f.id === fichaDados.id);
        if (index !== -1) state.fichas[index] = fichaDados;
    } else {
        state.fichas.push(fichaDados);
    }

    state.isEditing = false;
    UI.toggleView('list'); // Isso chamará o UI.renderFichasList() que acabamos de criar
    alert('Ficha Técnica salva com sucesso!');
};

UI.toggleView = (view) => {
    const isList = view === 'list';
    UI.elements.listView.classList.toggle('hidden', !isList);
    UI.elements.formView.classList.toggle('hidden', isList);
    
    document.getElementById('btnListView').classList.toggle('active', isList);
    document.getElementById('btnCreateView').classList.toggle('active', !isList);

    if (isList) UI.renderFichasList();
};

// --- LOGICA DE INGREDIENTES ---

UI.addIngredientRow = (alimento = null) => {
    const isManual = !alimento;
    const novoItem = {
        id: isManual ? `manual_${Date.now()}` : alimento.id,
        nome: isManual ? '' : alimento.nome,
        isManual: isManual,
        pb: isManual ? 0 : 100,
        fc: isManual ? 1 : alimento.fc,
        custoKg: isManual ? 0 : alimento.custoKg,
        kcal100g: isManual ? 0 : alimento.kcal100g,
        pl: 0, custo: 0, kcal: 0
    };

    // Calcula valores iniciais
    Object.assign(novoItem, FichaCalculator.calculateIngredient(novoItem.pb, novoItem.fc, novoItem.custoKg, novoItem.kcal100g));
    
    state.currentFicha.ingredientes.push(novoItem);
    UI.renderIngredientesTable();

    // Auto-foco se for manual
    if (isManual) {
        const lastRow = UI.elements.tbodyIngredientes.lastElementChild;
        lastRow.querySelector('input').focus();
    }
};

UI.updateIngredient = (index, field, value) => {
    const item = state.currentFicha.ingredientes[index];
    item[field] = field === 'nome' ? value : parseFloat(value) || 0;

    const calcs = FichaCalculator.calculateIngredient(item.pb, item.fc, item.custoKg, item.kcal100g);
    Object.assign(item, calcs);

    // Update UI pontual
    const row = UI.elements.tbodyIngredientes.rows[index];
    row.cells[3].textContent = `${item.pl}g`;
    row.cells[5].textContent = item.kcal;
    UI.updateSummary();
};

// --- RENDERIZAÇÃO ---

UI.renderIngredientesTable = () => {
    UI.elements.tbodyIngredientes.innerHTML = '';
    state.currentFicha.ingredientes.forEach((item, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.isManual ? `<input type="text" value="${item.nome}" oninput="UI.updateIngredient(${index}, 'nome', this.value)">` : `<strong>${item.nome}</strong>`}</td>
            <td><input type="number" value="${item.pb}" oninput="UI.updateIngredient(${index}, 'pb', this.value)"></td>
            <td><input type="number" value="${item.fc}" step="0.01" ${item.isManual ? '' : 'readonly'} oninput="UI.updateIngredient(${index}, 'fc', this.value)"></td>
            <td>${item.pl}g</td>
            <td><input type="number" value="${item.custoKg}" step="0.01" ${item.isManual ? '' : 'readonly'} oninput="UI.updateIngredient(${index}, 'custoKg', this.value)"></td>
            <td>${item.kcal}</td>
            <td><button type="button" class="btn-danger" onclick="UI.removeIngredient(${index})">X</button></td>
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
};

// --- EVENTOS E BINDINGS ---

function setupEventListeners() {
    // Navegação
    document.getElementById('btnListView').onclick = () => UI.toggleView('list');
    document.getElementById('btnCreateView').onclick = () => {
        state.isEditing = false;
        state.currentFicha = { id: Date.now().toString(), ingredientes: [], rendimento: 1 };
        UI.elements.formFicha.reset();
        UI.renderIngredientesTable();
        UI.toggleView('form');
    };
    document.getElementById('btnCancel').onclick = () => UI.toggleView('list');
    document.getElementById('btnManualIngrediente').onclick = () => UI.addIngredientRow();

    // Navegação Enter como Tab
    UI.elements.formFicha.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
            const elements = Array.from(UI.elements.formFicha.querySelectorAll('input:not([readonly]), select, textarea, button:not([type="button"])'));
            const next = elements[elements.indexOf(e.target) + 1];
            if (next) next.focus();
        }
    });

    // Busca de Alimentos
    UI.elements.searchAlimento.oninput = (e) => {
        const term = e.target.value.toLowerCase();
        if (term.length < 2) return UI.elements.searchResults.classList.add('hidden');

        const found = FoodDatabase.filter(f => f.nome.toLowerCase().includes(term));
        UI.elements.searchResults.innerHTML = found.map(f => `<div class="result-item" data-id="${f.id}">${f.nome}</div>`).join('');
        UI.elements.searchResults.classList.remove('hidden');
    };

    UI.elements.searchResults.onclick = (e) => {
        const id = e.target.getAttribute('data-id');
        if (id) {
            const alimento = FoodDatabase.find(f => f.id == id);
            UI.addIngredientRow(alimento);
            UI.elements.searchAlimento.value = '';
            UI.elements.searchResults.classList.add('hidden');
        }
    };
}

// Globalizar funções chamadas pelo HTML via string (onclick)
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

document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    UI.toggleView('list');
});