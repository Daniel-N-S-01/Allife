/**
 * Arquitetura de Software: State Management Simples
 */
const state = {
    viewDate: new Date(),
    weekdays: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
};

const elements = {
    grid: document.getElementById('calendarGrid'),
    display: document.getElementById('monthDisplay'),
    prevBtn: document.getElementById('prevMonth'),
    nextBtn: document.getElementById('nextMonth')
};

/**
 * Inicialização do Sistema
 */
function init() {
    render();
    bindEvents();
}

/**
 * Vinculação de Eventos (Event Listeners)
 */
function bindEvents() {
    elements.prevBtn.onclick = () => updateMonth(-1);
    elements.nextBtn.onclick = () => updateMonth(1);
}

function updateMonth(offset) {
    state.viewDate.setMonth(state.viewDate.getMonth() + offset);
    render();
}

/**
 * Renderização da UI
 * Prioriza textContent para prevenir vulnerabilidades de XSS.
 */
function render() {
    // Limpeza do Grid para nova renderização
    elements.grid.innerHTML = '';
    
    const year = state.viewDate.getFullYear();
    const month = state.viewDate.getMonth();

    // 1. Título Formatado (Internacionalização Nativa)
    const formatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
    elements.display.textContent = formatter.format(state.viewDate).toUpperCase();

    // 2. Cabeçalho dos Dias da Semana
    state.weekdays.forEach(day => {
        const div = document.createElement('div');
        div.className = 'weekday';
        div.textContent = day;
        elements.grid.appendChild(div);
    });

    // 3. Cálculos de Datas
    const firstDayIndex = new Date(year, month, 1).getDay();
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    const lastDayOfPrevMonth = new Date(year, month, 0).getDate();
    const today = new Date();

    // 4. Preenchimento de dias do mês anterior (Padding)
    for (let i = firstDayIndex; i > 0; i--) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'day other-month';
        dayDiv.textContent = lastDayOfPrevMonth - i + 1;
        elements.grid.appendChild(dayDiv);
    }

    // 5. Dias do Mês Atual
    for (let day = 1; day <= lastDayOfMonth; day++) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'day';
        dayDiv.textContent = day;

        // Lógica para marcar o dia atual de forma precisa
        const isToday = day === today.getDate() && 
                        month === today.getMonth() && 
                        year === today.getFullYear();
        
        if (isToday) dayDiv.classList.add('today');

        dayDiv.onclick = () => console.log(`Data selecionada: ${day}/${month + 1}/${year}`);
        
        elements.grid.appendChild(dayDiv);
    }
}

// Inicializa a aplicação quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', init);