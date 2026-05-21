const STORAGE_FICHAS = 'allife_fichas_tecnicas';
const STORAGE_PLANO = 'allife_plano_producao';

const diasDaSemana = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const refeicoes = ['Café da Manhã', 'Almoço', 'Jantar'];

const state = {
    fichas: [],
    plano: {}, // Formato: { "Segunda-Almoço": "id_da_ficha" }
    modalTarget: null // Guarda qual slot foi clicado
};

const UI = {
    grid: document.getElementById('calendarGrid'),
    modal: document.getElementById('modalSelectFicha'),
    select: document.getElementById('selectFicha'),
    title: document.getElementById('modalTitle'),
    btnRemover: document.getElementById('btnRemoverFicha'),
    shoppingSection: document.getElementById('shoppingListSection'),
    tbodyShopping: document.getElementById('tbodyShoppingList')
};

function init() {
    // Carrega dados do LocalStorage
    const fichasSalvas = localStorage.getItem(STORAGE_FICHAS);
    if (fichasSalvas) state.fichas = JSON.parse(fichasSalvas);

    const planoSalvo = localStorage.getItem(STORAGE_PLANO);
    if (planoSalvo) state.plano = JSON.parse(planoSalvo);

    populateSelect();
    renderGrid();
    setupEvents();
}

function renderGrid() {
    UI.grid.innerHTML = '';

    diasDaSemana.forEach(dia => {
        const col = document.createElement('div');
        col.className = 'day-column';
        
        const header = document.createElement('div');
        header.className = 'day-header';
        header.textContent = dia;
        col.appendChild(header);

        refeicoes.forEach(ref => {
            const slotKey = `${dia}-${ref}`;
            const fichaId = state.plano[slotKey];
            const ficha = fichaId ? state.fichas.find(f => f.id === fichaId) : null;

            const slot = document.createElement('div');
            slot.className = `meal-slot ${ficha ? 'filled' : ''}`;
            slot.onclick = () => openModal(slotKey, ref, dia);

            slot.innerHTML = `
                <div class="meal-title">${ref}</div>
                <div class="recipe-name">${ficha ? ficha.nome : '+ Adicionar'}</div>
            `;
            col.appendChild(slot);
        });

        UI.grid.appendChild(col);
    });
}

function populateSelect() {
    UI.select.innerHTML = '<option value="">-- Selecione uma Preparação --</option>';
    state.fichas.forEach(f => {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = `${f.nome} (${f.categoria})`;
        UI.select.appendChild(opt);
    });
}

function openModal(slotKey, refeicao, dia) {
    state.modalTarget = slotKey;
    UI.title.textContent = `${refeicao} de ${dia}`;
    
    const currentFichaId = state.plano[slotKey];
    UI.select.value = currentFichaId || '';
    
    if (currentFichaId) {
        UI.btnRemover.classList.remove('hidden');
    } else {
        UI.btnRemover.classList.add('hidden');
    }

    UI.modal.classList.remove('hidden');
}

function closeModal() {
    UI.modal.classList.add('hidden');
    state.modalTarget = null;
}

function salvarPlano() {
    localStorage.setItem(STORAGE_PLANO, JSON.stringify(state.plano));
    renderGrid();
    closeModal();
}

function gerarListaCompras() {
    const consolidador = {};

    // Varre todos os slots preenchidos no plano
    Object.values(state.plano).forEach(fichaId => {
        const ficha = state.fichas.find(f => f.id === fichaId);
        if (!ficha) return;

        ficha.ingredientes.forEach(ing => {
            if (!consolidador[ing.nome]) {
                consolidador[ing.nome] = { peso: 0, custo: 0 };
            }
            consolidador[ing.nome].peso += ing.pl;
            consolidador[ing.nome].custo += ing.custo;
        });
    });

    UI.tbodyShopping.innerHTML = '';
    let custoTotal = 0;

    if (Object.keys(consolidador).length === 0) {
        UI.tbodyShopping.innerHTML = '<tr><td colspan="3" style="text-align:center">Cardápio vazio. Adicione preparações primeiro.</td></tr>';
    } else {
        Object.entries(consolidador)
            .sort((a, b) => a[0].localeCompare(b[0])) // Ordem alfabética
            .forEach(([nome, dados]) => {
                custoTotal += dados.custo;
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${nome}</strong></td>
                    <td>${dados.peso.toFixed(2)} g</td>
                    <td>R$ ${dados.custo.toFixed(2)}</td>
                `;
                UI.tbodyShopping.appendChild(tr);
            });

        // Linha de Total
        const trTotal = document.createElement('tr');
        trTotal.innerHTML = `
            <td colspan="2" style="text-align:right"><strong>CUSTO TOTAL DA SEMANA:</strong></td>
            <td><strong>R$ ${custoTotal.toFixed(2)}</strong></td>
        `;
        UI.tbodyShopping.appendChild(trTotal);
    }

    UI.shoppingSection.classList.remove('hidden');
    UI.shoppingSection.scrollIntoView({ behavior: 'smooth' });
}

function setupEvents() {
    document.getElementById('btnCloseModal').onclick = closeModal;
    
    document.getElementById('btnConfirmarFicha').onclick = () => {
        const selecionado = UI.select.value;
        if (selecionado) {
            state.plano[state.modalTarget] = selecionado;
        } else {
            delete state.plano[state.modalTarget];
        }
        salvarPlano();
    };

    UI.btnRemover.onclick = () => {
        delete state.plano[state.modalTarget];
        salvarPlano();
    };

    document.getElementById('btnGerarLista').onclick = gerarListaCompras;
    document.getElementById('btnFecharLista').onclick = () => {
        UI.shoppingSection.classList.add('hidden');
    };
}

// Inicializa a página
document.addEventListener('DOMContentLoaded', init);