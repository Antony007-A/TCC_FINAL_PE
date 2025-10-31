document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const senha = document.getElementById("senha").value.trim();

    if (email === "" || senha === "") {
      alert("Por favor, preencha todos os campos.");
      return;
    }

    // Exemplo simples de validação (substituir por back-end real)
    if (email === "admin@pauloegydio.sp.gov.br" && senha === "12345") {
      alert("Login realizado com sucesso!");
      window.location.href = "dashboard.html";
    } else {
      alert("Credenciais inválidas. Tente novamente.");
    }
  });
});
