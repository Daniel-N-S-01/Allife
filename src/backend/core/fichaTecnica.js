/**
 * @file fichaTecnica.js
 * @description Core de lógica para o sistema Allife. 
 * Segue princípios de Clean Code e Separação de Preocupações.
 */

// 1. BANCO DE DADOS MOCK (Simulando uma API de Alimentos)
const FoodDatabase = [
    { id: 1, nome: "Arroz Integral", fc: 1.15, custoKg: 8.50, kcal100g: 130, prot100g: 2.6 },
    { id: 2, nome: "Feijão Preto", fc: 1.05, custoKg: 9.00, kcal100g: 77, prot100g: 4.5 },
    { id: 3, nome: "Patinho Bovino", fc: 1.20, custoKg: 38.00, kcal100g: 219, prot100g: 35.9 },
    { id: 4, nome: "Cebola Branca", fc: 1.10, custoKg: 4.20, kcal100g: 40, prot100g: 1.1 }
];

// 2. ESTADO GLOBAL DA APLICAÇÃO (Single Source of Truth)
const state = {
    fichas: [], // Lista de fichas salvas
    currentFicha: {
        id: null,
        nome: '',
        categoria: '',
        rendimento: 1,
        ingredientes: [], // { alimentoId, pb, pl, fc, custo, kcal }
        preparo: '',
        equipamentos: ''
    },
    isEditing: false
};

// 3. ENGINE DE CÁLCULO (Lógica Pura - Independente de UI)
const FichaCalculator = {
    /**
     * Calcula dados do ingrediente com base no Peso Bruto (PB)
     * Seguindo a regra: PL = PB / FC
     */
    calculateFromPB(pb, fc, custoKg, kcal100g) {
        const pl = pb / fc;
        const custo = (pb / 1000) * custoKg;
        const kcal = (pl / 100) * kcal100g;

        return {
            pl: parseFloat(pl.toFixed(2)),
            custo: parseFloat(custo.toFixed(2)),
            kcal: parseFloat(kcal.toFixed(2))
        };
    },

    /**
     * Soma os totais da ficha técnica
     */
    calculateTotals(ingredientes, rendimento) {
        const totals = ingredientes.reduce((acc, curr) => {
            acc.custo += curr.custo;
            acc.kcal += curr.kcal;
            return acc;
        }, { custo: 0, kcal: 0 });

        return {
            totalCusto: totals.custo,
            custoPorcao: totals.custo / rendimento,
            totalKcal: totals.kcal
        };
    }
};

// 4. CONTROLADOR DE INTERFACE (DOM Manipulation)
const UI = {
    elements: {
        listView: document.getElementById('listView'),
        formView: document.getElementById('formView'),
        tbodyFichas: document.getElementById('tbodyFichas'),
        tbodyIngredientes: document.getElementById('tbodyIngredientes'),
        searchAlimento: document.getElementById('searchAlimento'),
        searchResults: document.getElementById('search-results'),
        formFicha: document.getElementById('formFicha'),
        // Resumos
        totalCusto: document.getElementById('totalCusto'),
        totalCustoPorcao: document.getElementById('totalCustoPorcao'),
        totalKcal: document.getElementById('totalKcal')
    },

    toggleView(view) {
        if (view === 'list') {
            this.elements.listView.classList.remove('hidden');
            this.elements.formView.classList.add('hidden');
            this.renderFichasList();
        } else {
            this.elements.listView.classList.add('hidden');
            this.elements.formView.classList.remove('hidden');
        }
    },

    renderFichasList() {
        this.elements.tbodyFichas.innerHTML = '';
        state.fichas.forEach(ficha => {
            const tr = document.createElement('tr');
            const totals = FichaCalculator.calculateTotals(ficha.ingredientes, ficha.rendimento);
            
            tr.innerHTML = `
                <td>${ficha.nome}</td>
                <td>${ficha.categoria}</td>
                <td>R$ ${totals.custoPorcao.toLocaleString('pt-BR')}</td>
                <td>${Math.round(totals.totalKcal)} kcal</td>
                <td><button class="btn-secondary" onclick="UI.editFicha('${ficha.id}')">Editar</button></td>
            `;
            this.elements.tbodyFichas.appendChild(tr);
        });
    },

    renderIngredientes() {
        this.elements.tbodyIngredientes.innerHTML = '';
        state.currentFicha.ingredientes.forEach((item, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${item.nome}</strong></td>
                <td><input type="number" value="${item.pb}" onchange="UI.updateIngrediente(${index}, this.value)"></td>
                <td><input type="number" value="${item.fc}" step="0.01" readonly></td>
                <td>${item.pl}g</td>
                <td>R$ ${item.custo.toFixed(2)}</td>
                <td>${item.kcal}</td>
                <td><button type="button" class="btn-danger" onclick="UI.removeIngrediente(${index})">X</button></td>
            `;
            this.elements.tbodyIngredientes.appendChild(tr);
        });
        this.updateSummary();
    },

    updateSummary() {
        const totals = FichaCalculator.calculateTotals(
            state.currentFicha.ingredientes, 
            parseInt(document.getElementById('rendimento').value) || 1
        );
        this.elements.totalCusto.textContent = `R$ ${totals.totalCusto.toFixed(2)}`;
        this.elements.totalCustoPorcao.textContent = `R$ ${totals.custoPorcao.toFixed(2)}`;
        this.elements.totalKcal.textContent = `${Math.round(totals.totalKcal)} kcal`;
    }
};

// 5. LÓGICA DE NEGÓCIO E EVENTOS
UI.addIngrediente = (alimento) => {
    // Implementando a regra 4: Placeholder/Autopreenchimento
    const defaultPB = 100; // Valor padrão sugerido
    const calculos = FichaCalculator.calculateFromPB(defaultPB, alimento.fc, alimento.custoKg, alimento.kcal100g);

    const novoItem = {
        alimentoId: alimento.id,
        nome: alimento.nome,
        pb: defaultPB,
        fc: alimento.fc,
        custoKg: alimento.custoKg,
        kcal100g: alimento.kcal100g,
        ...calculos
    };

    state.currentFicha.ingredientes.push(novoItem);
    UI.renderIngredientes();
    UI.elements.searchResults.classList.add('hidden');
    UI.elements.searchAlimento.value = '';
};

UI.updateIngrediente = (index, novoPB) => {
    const item = state.currentFicha.ingredientes[index];
    const pb = parseFloat(novoPB) || 0;
    
    const novosCalculos = FichaCalculator.calculateFromPB(pb, item.fc, item.custoKg, item.kcal100g);
    state.currentFicha.ingredientes[index] = { ...item, pb, ...novosCalculos };
    
    UI.renderIngredientes();
};

UI.removeIngrediente = (index) => {
    state.currentFicha.ingredientes.splice(index, 1);
    UI.renderIngredientes();
};

// 6. BUSCA DE ALIMENTOS (Debounce simplificado)
UI.elements.searchAlimento.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    if (term.length < 2) {
        UI.elements.searchResults.classList.add('hidden');
        return;
    }

    const filtered = FoodDatabase.filter(f => f.nome.toLowerCase().includes(term));
    UI.elements.searchResults.innerHTML = '';
    
    filtered.forEach(alimento => {
        const div = document.createElement('div');
        div.className = 'result-item';
        div.textContent = `${alimento.nome} (FC: ${alimento.fc})`;
        div.onclick = () => UI.addIngrediente(alimento);
        UI.elements.searchResults.appendChild(div);
    });

    UI.elements.searchResults.classList.remove('hidden');
});

// 7. PERSISTÊNCIA E NAVEGAÇÃO
document.getElementById('btnCreateView').onclick = () => {
    state.currentFicha = { id: Date.now().toString(), ingredientes: [], rendimento: 1 };
    UI.elements.formFicha.reset();
    UI.renderIngredientes();
    UI.toggleView('form');
};

document.getElementById('btnCancel').onclick = () => UI.toggleView('list');

UI.elements.formFicha.onsubmit = (e) => {
    e.preventDefault();
    
    const formData = {
        ...state.currentFicha,
        nome: document.getElementById('nome').value,
        categoria: document.getElementById('categoria').value,
        rendimento: parseInt(document.getElementById('rendimento').value),
        preparo: document.getElementById('preparo').value,
        equipamentos: document.getElementById('equipamentos').value
    };

    state.fichas.push(formData);
    UI.toggleView('list');
    alert('Ficha Técnica salva com sucesso no Allife!');
};

// Inicialização
document.getElementById('btnListView').onclick = () => UI.toggleView('list');
document.addEventListener('DOMContentLoaded', () => UI.toggleView('list'));