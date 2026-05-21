document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value.trim();

        if (email === "admin@allife.com" && password === "123456") {
            const sessaoUsuario = {
                loginAtivo: true,
                email: email,
                timestamp: Date.now()
            };

            localStorage.setItem('allife_session', JSON.stringify(sessaoUsuario));
            
            // Redireciona para a ficha tecnica considerando a estrutura de pastas
            window.location.href = '../fichaTecnica/fichaTecnica.html';
        } else {
            alert('Credenciais incorretas. Use admin@allife.com e senha 123456.');
        }
    });
});