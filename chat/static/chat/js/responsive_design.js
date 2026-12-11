(function () {
    const appShell = document.querySelector(".app-shell");
    const menuButton = document.querySelector(".responsive-menu-button");
    const backdrop = document.querySelector(".mobile-backdrop");
    const messageInput = document.querySelector(".input");
    const messageForm = document.querySelector(".form");
    const mobileQuery = window.matchMedia("(max-width: 750px)");

    if (!appShell || !menuButton) return;

    // Le champ repart toujours de sa hauteur normale avant de mesurer son contenu.
    // Cela permet aussi de le réduire immédiatement quand l'utilisateur efface son texte.
    function resizeMessageInput() {
        if (!messageInput) return;

        const normalHeight = 42;
        const maximumHeight = 150;
        messageInput.style.height = `${normalHeight}px`;

        if (!messageInput.value.trim()) {
            messageInput.style.overflowY = "hidden";
            return;
        }

        const nextHeight = Math.min(messageInput.scrollHeight, maximumHeight);
        messageInput.style.height = `${nextHeight}px`;
        messageInput.style.overflowY = messageInput.scrollHeight > maximumHeight ? "auto" : "hidden";
    }

    function isMobile() {
        return mobileQuery.matches;
    }

    function setMenuState(isOpen) {
        const open = isMobile() && isOpen;
        appShell.classList.toggle("sidebar-open", open);
        menuButton.textContent = open ? "✕" : "☰";
        menuButton.setAttribute("aria-expanded", String(open));
        menuButton.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
        if (backdrop) backdrop.setAttribute("aria-hidden", String(!open));
    }

    menuButton.addEventListener("click", function () {
        setMenuState(!appShell.classList.contains("sidebar-open"));
    });

    if (backdrop) backdrop.addEventListener("click", function () {
        setMenuState(false);
    });

    window.addEventListener("keydown", function (event) {
        if (event.key === "Escape") setMenuState(false);
    });

    function handleViewportChange() {
        setMenuState(false);
        resizeMessageInput();
    }

    if (mobileQuery.addEventListener) {
        mobileQuery.addEventListener("change", handleViewportChange);
    } else {
        mobileQuery.addEventListener(handleViewportChange);
    }

    // On écoute la saisie ici afin que le formulaire reste autonome côté responsive.
    if (messageInput) {
        messageInput.addEventListener("input", resizeMessageInput);
        resizeMessageInput();
    }

    // script.js vide le champ après l'envoi ; on le remet donc à sa hauteur de départ.
    if (messageForm) {
        messageForm.addEventListener("submit", resizeMessageInput);
    }

    setMenuState(false);
}());