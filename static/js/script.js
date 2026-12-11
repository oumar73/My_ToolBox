(function () {
    const appShell = document.querySelector(".app-shell");
    const menuButton = document.querySelector(".responsive-menu-button");
    const backdrop = document.querySelector(".mobile-backdrop");
    const mobileQuery = window.matchMedia("(max-width: 750px)");

    if (!appShell || !menuButton) return;

    function setMenuState(isOpen) {
        const open = mobileQuery.matches && isOpen;
        appShell.classList.toggle("sidebar-open", open);
        menuButton.textContent = open ? "✕" : "☰";
        menuButton.setAttribute("aria-expanded", String(open));
        menuButton.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");

        if (backdrop) {
            backdrop.setAttribute("aria-hidden", String(!open));
        }
    }

    menuButton.addEventListener("click", function () {
        setMenuState(!appShell.classList.contains("sidebar-open"));
    });

    if (backdrop) {
        backdrop.addEventListener("click", function () {
            setMenuState(false);
        });
    }

    window.addEventListener("keydown", function (event) {
        if (event.key === "Escape") setMenuState(false);
    });

    function handleViewportChange() {
        setMenuState(false);
    }

    if (mobileQuery.addEventListener) {
        mobileQuery.addEventListener("change", handleViewportChange);
    } else {
        mobileQuery.addListener(handleViewportChange);
    }

    setMenuState(false);
}());
