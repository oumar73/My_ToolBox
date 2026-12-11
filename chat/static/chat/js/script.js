const boite_dialogue = document.querySelector(".boite_dialogue");
const form = document.querySelector(".form")
const btn_envoyer = document.querySelector(".btn_envoyer");
const input = document.querySelector(".input");

// Affiche progressivement la réponse reçue, puis restaure son rendu Markdown final.
function afficherProgressivement(element, texte, vitesse = 1) {
    return new Promise((resolve) => {
        let index = 0;
        element.textContent = "";

        if (!texte) {
            element.innerHTML = marked.parse("");
            resolve();
            return;
        }

        const interval = setInterval(() => {
            element.textContent += texte[index];
            index += 1;
            // boite_dialogue.scrollTop = boite_dialogue.scrollHeight;

            if (index >= texte.length) {
                clearInterval(interval);
                element.innerHTML = marked.parse(texte);
                resolve();
            }
        }, vitesse);
    });
}

// Ajoute une action de copie sans inclure le bouton dans le contenu copié.
function ajouterBoutonCopier(message, contenu) {
    const boutonCopier = document.createElement("button");
    boutonCopier.type = "button";
    boutonCopier.className = "copy-message-btn";
    boutonCopier.textContent = "Copier";
    boutonCopier.setAttribute("aria-label", "Copier le message");

    boutonCopier.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(contenu.innerText);
            boutonCopier.textContent = "Copié";
            setTimeout(() => { boutonCopier.textContent = "Copier"; }, 1400);
        } catch (error) {
            boutonCopier.textContent = "Échec";
        }
    });

    message.appendChild(boutonCopier);
}

// Prépare une bulle avec une zone de texte indépendante de son bouton d'action.
function creerBulleMessage(classes) {
    const message = document.createElement("div");
    const contenu = document.createElement("div");
    message.classList.add("message", ...classes);
    contenu.className = "message-content";
    message.appendChild(contenu);
    ajouterBoutonCopier(message, contenu);
    return { message, contenu };
}

// le input s'aggrandi au fur et a mesure que l'utilisateur entre du texte
input.addEventListener("input", function () {
    this.style.height = "auto",
        this.style.height = this.scrollHeight + "px";
});
// id de la conversation pour permetre a js et python de savoir a quelle conversation ils sont entrain de parler
let conversationid = null;
// le bouton qui permet de creer une nouvelle conversation
const btn_nouvelle_conversation = document.querySelector(".btn_nouvelle_conversation");
btn_nouvelle_conversation.addEventListener("click", () => {
    conversationid = null;
    boite_dialogue.innerHTML = "";
    input.value = "";
})
// envoi de la question et recuperation de la reponse
form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const question = input.value;
    if (!question) return;
    // afficher la question de l'utilisateur dans le front
    // const heure_user=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    const { message: userquestion, contenu: userquestionContent } = creerBulleMessage(["userquestion"]);
    userquestionContent.textContent = question;
    boite_dialogue.appendChild(userquestion);
    input.value = "";
    // input.style.height="40px";
    boite_dialogue.scrollTop = boite_dialogue.scrollHeight;

    // La bulle et son indicateur apparaissent immédiatement pendant l'attente du backend.
    const { message: ai_message, contenu: aiMessageContent } = creerBulleMessage(["aireponse"]);
    aiMessageContent.innerHTML = '<span class="thinking-indicator">L\'IA réfléchit<span class="thinking-dots">...</span></span>';
    boite_dialogue.appendChild(ai_message);
    boite_dialogue.scrollTop = boite_dialogue.scrollHeight;

    // envoyer la question au backend
    try {
        const reponse = await fetch("/chat/", {
            method: "POST",
            headers: {
                "content-type": "application/json",
                "X-CSRFToken": document.querySelector("[name=csrfmiddlewaretoken]").value
            },
            body: JSON.stringify({ question: question, conversation_id: conversationid })
        });

        // if (!reponse.ok) {
        //     throw new Error(`HTTP ${reponse.status} ${reponse.statusText}`);
        // }

        const data = await reponse.json();

        if (data.error) {
            aiMessageContent.textContent = data.error;
        }
        else {
            await afficherProgressivement(aiMessageContent, data.answer);
            // si l'id est vide alors on charge l'historique pour que la nouvelle conversation apparaisse
            // dans l'histrorique et on met a jour l'id de la conversation
            if (!conversationid) {
                await charger_historique();
                conversationid = data.conversation_id;
            }
            // sinon on met juste a jour l'id de la conversation
            else {
                conversationid = data.conversation_id;
            }
        }
        // boite_dialogue.scrollTop = boite_dialogue.scrollHeight;

    } catch (error) {
        // suppression de la question envoyer dans le boite de dialogue
        // boite_dialogue.removeChild(userquestion);
        // remettre la question dans l'inpute
        input.value = question;
        // afficher un message d'erreur dans le boite de dialogue
        aiMessageContent.textContent = "Erreur de connexion. Verifier votre internet et réessayer.";
        boite_dialogue.scrollTop = boite_dialogue.scrollHeight;
    };
})
console.log(window.innerWidth);
// fonction qui permet de charger les conversation dans l'historique des conversation et de vider la boite de dialogue
// selection du menu d'historique d'une conversation
const menu_conversations = document.querySelector(".menu_conversations");
// conversation selectionner au clique droit dans l'historique
let id_conversation_selectionner = null;
async function charger_historique(params) {
    // chercher les conversation dans le backend
    const reponse = await fetch("/chat/conversations/");
    const data = await reponse.json();
    // selection du conteneur de l'historique des conversation
    const historique = document.querySelector(".historique");
    // vider le conteneur de l'historique des conversation
    historique.innerHTML = "";
    // ajouter les conversation dans l'historique
    data.conversations.forEach(conv => {
        const conv_element_historique = document.createElement("div");
        conv_element_historique.classList.add("elem_historique");
        if (conv.est_epingler) {
            conv_element_historique.innerHTML = `<p>${conv.titre} 📌</p>`;
        }
        else {
            conv_element_historique.innerHTML = `<p>${conv.titre}</p>`;
        }


        conv_element_historique.dataset.id = conv.id;
        conv_element_historique.dataset.est_epingler = conv.est_epingler;
        historique.appendChild(conv_element_historique);
        // double clique a un element d'un historique pour afficher le menu
        conv_element_historique.addEventListener("contextmenu", function (e) {
            e.preventDefault();
            e.stopPropagation();

            id_conversation_selectionner = conv.id;
            menu_conversations.style.display = "block";
            menu_conversations.style.top = e.pageY + "px";
            menu_conversations.style.left = e.pageX + "px";
            const btn_epingler = document.querySelector('.btn_epingler');
            if (btn_epingler) {
                console.log(btn_epingler);

                const conversation_contextmenu = document.querySelector(`.elem_historique[data-id="${conv.id}"]`);
                if (conversation_contextmenu) {
                    if (conversation_contextmenu.dataset.est_epingler === "true") {
                        btn_epingler.textContent = "Dépingler";
                    } else {
                        btn_epingler.textContent = "Épingler";
                    }
                }
            }
        })
    });
    // quand on clique sur une conversation dans l'historique on affiche les messages de cette conversation dans le boite de dialogue
    const conversations_toucher = document.querySelectorAll(".elem_historique");
    conversations_toucher.forEach(conv => {
        conv.addEventListener("click", function () {
            // recuperation de l'id de la conversation
            const conv_id = this.dataset.id;
            // chercher les messages de la conversation dans le backend
            charger_messages(conv_id);
        })
    })
}
// appele de la fonction de chargement de l'historique des conversation au chargement de la page
charger_historique();
// femer le menu d'une conversation de l'historique
document.addEventListener("click", (e) => {
    if (!e.target.closest(".menu_conversations")) {
        menu_conversations.style.display = "none";
    }
})
// fonction permenttant de supprimer une conversation dans l'historique
const btn_supprimer_conv = document.querySelector(".btn_supprimer_conv");
btn_supprimer_conv.addEventListener("click", async function (e) {
    e.preventDefault();
    if (!id_conversation_selectionner) return;
    try {
        const response = await fetch(`/chat/supprimer/${id_conversation_selectionner}`, {
            method: "DELETE",
            headers: {
                "X-CSRFToken": document.querySelector("[name=csrfmiddlewaretoken]").value
            }
        });
        const data = await response.json();
        if (data.succes) {
            const conversation_supprimer = document.querySelector(`.elem_historique[data-id="${id_conversation_selectionner}"]`);
            if (conversation_supprimer) {
                conversation_supprimer.remove()
            }
            if (String(id_conversation_selectionner) === String(conversationid)) {
                conversationid = null;
                boite_dialogue.innerHTML = "";
            }
            menu_conversations.style.display = "none";
            await charger_historique();
        }
        else {
            alert("impossible de supprimer la conversation")
        }
    }
    catch (error) {
        console.error(error);
        alert("erreur lors de la suppression")
    };

})
// programme qui permet d'epingler un message
const btn_epingler = document.querySelector(".btn_epingler");
btn_epingler.addEventListener("click", async function (e) {
    e.preventDefault();
    if (!id_conversation_selectionner) return;
    try {
        const response = await fetch(`/chat/epingler/${id_conversation_selectionner}`, {
            method: "PATCH",
            headers: {
                "X-CSRFToken": document.querySelector("[name=csrfmiddlewaretoken]").value
            }
        });
        const data = await response.json();
        if (data.succes) {
            await charger_historique();
            menu_conversations.style.display = "none";
        } else {
            alert("impossible d'epingler la conversation")
        }

    } catch (error) {
        console.log(error);
        alert("erreur lors de l'epinlgage");
    };
})
// programme qui permet de renommer une conversation
const btn_renommer = document.querySelector(".btn_renommer");
btn_renommer.addEventListener("click", async function (e) {
    e.preventDefault();
    if (!id_conversation_selectionner) return;
    const nouveau_titre = prompt("Entrez le nouveau titre de la conversation :")
    if (!nouveau_titre) return;
    try {
        const response = await fetch(`/chat/modifier_titre/${id_conversation_selectionner}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": document.querySelector("[name=csrfmiddlewaretoken]").value
            },
            body: JSON.stringify({ titre: nouveau_titre })
        })
        const data = await response.json();
        if (data.succes) {
            await charger_historique();
            menu_conversations.style.display = "none";
        } else {
            alert("impossible de renommer la conversation");
        }
    } catch (error) {
        console.log(error);
        alert("erreur lors du renomage, veillez reessayer")
    }


})

// fonction qui permet de charger les messages d'une conversation dans le boite de dialogue
async function charger_messages(id_conv) {
    // vider le boite de dialogue
    boite_dialogue.innerHTML = "";
    // mettre a jour conversationid avec l'id de la conversation selectionner
    conversationid = id_conv;
    // recuperation des messages de la conversation selectionner depuis le backend
    const reponse = await fetch(`/chat/messages/${id_conv}/`);
    const data = await reponse.json();
    // affichage des messages dans le boite de dialogue
    data.messages.forEach(msg => {
        const { message, contenu: messageContent } = creerBulleMessage([]);
        if (msg.role === "ai") {
            messageContent.innerHTML = marked.parse(msg.contenu);
            message.classList.add("aireponse");
        }
        else {
            messageContent.textContent = msg.contenu;
            message.classList.add("userquestion");
        }
        boite_dialogue.appendChild(message);
    });
    boite_dialogue.scrollTop = boite_dialogue.scrollHeight;
}

