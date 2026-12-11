// alert(window.innerWidth);
const categorySelect = document.querySelector("#category-select");
const contentTypeSelect = document.querySelector("#content-type-select");
const toneSelect = document.querySelector("#tone-select");
const generationForm = document.querySelector("#generation-form");
const resultOutput = document.querySelector(".result-output");
const resultStatus = document.querySelector(".result-status");
const generateContentButton = document.querySelector("#generate-content-button");
const copyResultButton = document.querySelector("#copy-result-button");
const regenerateContentButton = document.querySelector("#regenerate-content-button");
const saveGenerationButton = document.querySelector("#save-generation-button");

function updateResultStatus(label, state) {
    const statusIcons = {
        pending: "i",
        processing: "...",
        success: "OK",
        error: "!",
    };
    resultStatus.className = `result-status result-status--${state}`;
    resultStatus.querySelector(".result-status-icon").textContent = statusIcons[state];
    resultStatus.querySelector(".result-status-text").textContent = label;
}

// Récupère le token CSRF présent dans le formulaire Django.
function getCsrfToken() {
    return document.querySelector("[name=csrfmiddlewaretoken]").value;
}
// la fonction qui génère le contenu en appelant la vue Django
//  via AJAX. Elle est appelée par le bouton de génération et le bouton de régénération.
async function generateContent() {
    generateContentButton.disabled = true;
    generateContentButton.textContent = "Génération...";
    generateContentButton.disabled = true;
    regenerateContentButton.disabled = true;
    copyResultButton.disabled = true;
    saveGenerationButton.disabled = true;
    updateResultStatus("Génération en cours...", "processing");

    try {
        // Envoie les champs du formulaire à la vue de génération.
        const response = await fetch(window.location.href, {
            method: "POST",
            headers: {
                "X-CSRFToken": getCsrfToken(),
                "X-Requested-With": "XMLHttpRequest",
            },
            body: new FormData(generationForm),
        });
        const data = await response.json();

        // Une réponse HTTP en erreur contient un message que l'on affiche à l'utilisateur.
        if (!response.ok) {
            const errorMessage = data.error || "Vérifiez les données saisies.";
            throw new Error(errorMessage);
        }

        // Le résultat est disponible : on l'affiche et on autorise la sauvegarde.
        resultOutput.innerHTML = marked.parse(data.answer);
        copyResultButton.disabled = false;
        regenerateContentButton.disabled = false;
        generateContentButton.disabled = false;
        saveGenerationButton.disabled = false;
        updateResultStatus("Contenu généré", "success");
    } catch (error) {
        resultOutput.textContent = error.message;
        regenerateContentButton.disabled = true;
        updateResultStatus("La génération a échoué", "error");
    } finally {
        generateContentButton.disabled = false;
        generateContentButton.textContent = "Générer le contenu";
    }
}

// Soumet le formulaire de génération de contenu en AJAX pour éviter le rechargement de la page.
generationForm.addEventListener("submit", (event) => {
    // Empêche le rechargement de la page et permet un échange en AJAX.
    event.preventDefault();
    generateContent();
});
// le bouton qui régénère le contenu. Il est désactivé tant qu'aucun résultat n'est disponible.
regenerateContentButton.addEventListener("click", () => {
    if (generationForm.reportValidity()) {
        generateContent();
    }
});
// le bouton qui copie le résultat dans le presse-papiers. Il est désactivé tant qu'aucun résultat n'est disponible.
copyResultButton.addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(resultOutput.innerText);
        updateResultStatus("Contenu copié", "success");
        window.setTimeout(() => {
            updateResultStatus("Contenu généré", "success");
        }, 1200);
    } catch (error) {
        updateResultStatus("La copie a échoué", "error");
    }
});
// le bouton qui sauvegarde le résultat dans l'historique. Il est désactivé tant qu'aucun résultat n'est disponible.
saveGenerationButton.addEventListener("click", async () => {
    // Le bouton est normalement désactivé avant une génération réussie.
    saveGenerationButton.disabled = true;
    updateResultStatus("Sauvegarde en cours...", "processing");

    try {
        // La vue lit les données stockées côté serveur dans la session.
        const response = await fetch("/Tools/generateur-contenu/save/", {
            method: "POST",
            headers: {
                "X-CSRFToken": getCsrfToken(),
            },
        });
        const data = await response.json();

        // Si la session est valide, la vue a créé l'entrée dans l'historique.
        if (!response.ok) {
            throw new Error(data.error || "La sauvegarde a échoué.");
        }

        updateResultStatus("Contenu sauvegardé", "success");
    } catch (error) {
        // En cas d'échec, le bouton redevient disponible pour permettre un nouvel essai.
        updateResultStatus("La sauvegarde a échoué", "error");
        saveGenerationButton.disabled = false;
        resultOutput.textContent = error.message;
    }
});
// Lorsque l'utilisateur change la catégorie, on recharge les types de contenu et les tons disponibles pour cette catégorie. Les deux listes sont désactivées tant que la requête n'est pas terminée.
categorySelect.addEventListener("change", async () => {
    // Recharge les types et les tons chaque fois que la catégorie change.
    const categoryId = categorySelect.value;

    contentTypeSelect.innerHTML = "";
    toneSelect.innerHTML = "";
    contentTypeSelect.disabled = true;
    toneSelect.disabled = true;

    if (!categoryId) {
        // Sans catégorie, les deux listes restent vides et désactivées.
        contentTypeSelect.innerHTML =
            '<option value="">Choisir d\'abord une catégorie</option>';
        toneSelect.innerHTML =
            '<option value="">Choisir d\'abord une catégorie</option>';
        return;
    }

    contentTypeSelect.innerHTML = '<option value="">Chargement...</option>';
    toneSelect.innerHTML = '<option value="">Chargement...</option>';

    try {
        // Demande au serveur les options liées à la catégorie sélectionnée.
        const response = await fetch(`/Tools/categories/${categoryId}/options/`);
        const data = await response.json();

        contentTypeSelect.innerHTML =
            '<option value="">Choisir un type de contenu</option>';
        toneSelect.innerHTML = '<option value="">Choisir un ton</option>';

        // Transforme chaque type reçu en option HTML.
        data.content_types.forEach((contentType) => {
            const option = document.createElement("option");
            option.value = contentType.id;
            option.textContent = contentType.name;
            contentTypeSelect.appendChild(option);
        });

        // Transforme chaque ton reçu en option HTML.
        data.tones.forEach((tone) => {
            const option = document.createElement("option");
            option.value = tone.id;
            option.textContent = tone.name;
            toneSelect.appendChild(option);
        });

        contentTypeSelect.disabled = data.content_types.length === 0;
        toneSelect.disabled = data.tones.length === 0;
    } catch (error) {
        // Informe l'utilisateur si le chargement des options échoue.
        contentTypeSelect.innerHTML =
            '<option value="">Erreur de chargement</option>';
        toneSelect.innerHTML =
            '<option value="">Erreur de chargement</option>';
    }
});
